import { template, types as t } from "@babel/core";
import type { NodePath, Visitor } from "@babel/core";
import { walkUpTransparentExprWrappers } from "@babel/helper-skip-transparent-expression-wrappers";

import {
  collectParamReferences,
  collectShadowedParamsNames,
  declareMovedParams,
  getParamNames,
  getParamsInitBlock,
  referencesBodyDeclaration,
  restInitStatements,
  wrapBodyInScopeIIFE,
} from "./shadow-utils.ts";

const buildRest = template.statement(`
  for (var LEN = ARGUMENTS.length,
           ARRAY = new Array(ARRAY_LEN),
           KEY = START;
       KEY < LEN;
       KEY++) {
    ARRAY[ARRAY_KEY] = ARGUMENTS[KEY];
  }
`);

const restIndex = template.expression(`
  (INDEX < OFFSET || ARGUMENTS.length <= INDEX) ? undefined : ARGUMENTS[INDEX]
`);

const restIndexImpure = template.expression(`
  REF = INDEX, (REF < OFFSET || ARGUMENTS.length <= REF) ? undefined : ARGUMENTS[REF]
`);

const restLength = template.expression(`
  ARGUMENTS.length <= OFFSET ? 0 : ARGUMENTS.length - OFFSET
`);

function referencesRest(
  path: NodePath<t.Identifier | t.JSXIdentifier>,
  state: State,
) {
  if (path.node.name === state.name) {
    // Check rest parameter is not shadowed by a binding in another scope.
    return path.scope.bindingIdentifierEquals(state.name, state.outerBinding);
  }

  return false;
}

type Candidate = {
  cause: "argSpread" | "indexGetter" | "lengthGetter";
  path: NodePath<t.Identifier | t.JSXIdentifier>;
};

type State = {
  fn: NodePath<t.Function>;
  references: NodePath<t.Identifier | t.JSXIdentifier>[];
  offset: number;

  outerBinding: t.Identifier;

  // candidate member expressions we could optimise if there are no other references
  candidates: Candidate[];

  // local rest binding name
  name: string;

  /*
  It may be possible to optimize the output code in certain ways, such as
  not generating code to initialize an array (perhaps substituting direct
  references to arguments[i] or arguments.length for reads of the
  corresponding rest parameter property) or positioning the initialization
  code so that it may not have to execute depending on runtime conditions.

  This property tracks eligibility for optimization. "deopted" means give up
  and don't perform optimization. For example, when any of rest's elements /
  properties is assigned to at the top level, or referenced at all in a
  nested function.
  */
  deopted: boolean;
  noOptimise?: boolean;
};

const memberExpressionOptimisationVisitor: Visitor<State> = {
  Scope(path, state) {
    // check if this scope has a local binding that will shadow the rest parameter
    if (!path.scope.bindingIdentifierEquals(state.name, state.outerBinding)) {
      path.skip();
    }
  },

  Flow(path: NodePath<t.Flow>) {
    // Do not skip TypeCastExpressions as the contain valid non flow code
    if (path.isTypeCastExpression()) return;
    // don't touch reference in type annotations
    path.skip();
  },

  "Function|StaticBlock|ClassProperty|ClassPrivateProperty|ClassAccessorProperty"(
    path,
    state,
  ) {
    // Detect whether any reference to rest is contained in nested functions,
    // static blocks or class fields to determine if deopt is necessary.
    const oldNoOptimise = state.noOptimise;
    state.noOptimise = true;
    path.traverse(memberExpressionOptimisationVisitor, state);
    state.noOptimise = oldNoOptimise;

    // Skip because optimizing references to rest would refer to the `arguments`
    // of the nested function.
    path.skip();
  },

  ReferencedIdentifier(path, state) {
    const { node } = path;

    // we can't guarantee the purity of arguments
    if (node.name === "arguments") {
      state.deopted = true;
    }

    // is this a referenced identifier and is it referencing the rest parameter?
    if (!referencesRest(path, state)) return;

    if (state.noOptimise) {
      state.deopted = true;
    } else {
      const { parentPath } = path;

      // Is this identifier in a parameter? The rest parameter is in its TDZ.
      if (
        path.findParent(p => p.parentPath === state.fn)?.listKey === "params"
      ) {
        return;
      }

      // ex: `args[0]`
      // ex: `args.whatever`
      if (parentPath.isMemberExpression({ object: node })) {
        // `(args[0])()` calls `args[0]` with `args` as `this` too.
        const { node: memberNode, parentPath: grandparentPath } =
          walkUpTransparentExprWrappers(parentPath);

        const argsOptEligible =
          !state.deopted &&
          !(
            // ex: `args[0] = "whatever"`
            (grandparentPath.isAssignmentExpression() &&
              memberNode === grandparentPath.node.left) || // ex: `[args[0]] = ["whatever"]`
            grandparentPath.isLVal() || // ex: `for (rest[0] in this)`
            // ex: `for (rest[0] of this)`
            grandparentPath.isForXStatement() || // ex: `++args[0]`
            // ex: `args[0]--`
            grandparentPath.isUpdateExpression() || // ex: `delete args[0]`
            grandparentPath.isUnaryExpression({ operator: "delete" }) || // ex: `args[0]()`
            // ex: `args[0]?.()`
            // ex: `new args[0]()`
            // ex: `new args[0]`
            ((grandparentPath.isCallExpression() ||
              grandparentPath.isOptionalCallExpression() ||
              grandparentPath.isNewExpression()) &&
              memberNode === grandparentPath.node.callee) ||
            // ex: a tagged template with `args[0]` as its tag
            grandparentPath.isTaggedTemplateExpression({ tag: memberNode })
          );
        if (argsOptEligible) {
          if (parentPath.node.computed) {
            // if we know that this member expression is referencing a number then
            // we can safely optimise it
            if (parentPath.get("property").isBaseType("number")) {
              state.candidates.push({ cause: "indexGetter", path });
              return;
            }
          } else if (
            // @ts-expect-error .length must not be a private name
            parentPath.node.property.name === "length"
          ) {
            // args.length
            state.candidates.push({ cause: "lengthGetter", path });
            return;
          }
        }
      }

      // we can only do these optimizations if the rest variable would match
      // the arguments exactly
      // optimise single spread args in calls
      // ex: fn(...args)
      if (state.offset === 0 && parentPath.isSpreadElement()) {
        const call = parentPath.parentPath;
        if (call.isCallExpression() && call.node.arguments.length === 1) {
          state.candidates.push({ cause: "argSpread", path });
          return;
        }
      }

      state.references.push(path);
    }
  },

  /**
   * Deopt on use of a binding identifier with the same name as our rest param.
   *
   * See https://github.com/babel/babel/issues/2091
   */

  BindingIdentifier(path, state) {
    if (referencesRest(path, state)) {
      state.deopted = true;
    }
  },
};

function getParamsCount(node: t.Function) {
  let count = node.params.length;
  // skip the first parameter if it is a TypeScript 'this parameter'
  if (count > 0 && t.isIdentifier(node.params[0], { name: "this" })) {
    count -= 1;
  }
  return count;
}

function hasRest(node: t.Function) {
  const length = node.params.length;
  return length > 0 && t.isRestElement(node.params[length - 1]);
}

function optimiseIndexGetter(
  path: NodePath<t.Identifier | t.JSXIdentifier>,
  argsId: t.Identifier,
  offset: number,
) {
  const offsetLiteral = t.numericLiteral(offset);
  let index;
  const parent = path.parent as t.MemberExpression;

  if (t.isNumericLiteral(parent.property)) {
    index = t.numericLiteral(parent.property.value + offset);
  } else if (offset === 0) {
    // Avoid unnecessary '+ 0'
    index = parent.property;
  } else {
    index = t.binaryExpression(
      "+",
      parent.property,
      t.cloneNode(offsetLiteral),
    );
  }

  const { scope, parentPath } = path;
  if (!scope.isPure(index)) {
    const temp = scope.generateUidIdentifierBasedOnNode(index);
    scope.push({ id: temp, kind: "var" });
    parentPath.replaceWith(
      restIndexImpure({
        ARGUMENTS: argsId,
        OFFSET: offsetLiteral,
        INDEX: index,
        REF: t.cloneNode(temp),
      }),
    );
  } else {
    parentPath.replaceWith(
      restIndex({
        ARGUMENTS: argsId,
        OFFSET: offsetLiteral,
        INDEX: index,
      }),
    );
    const replacedParentPath = parentPath as NodePath<t.ConditionalExpression>;

    // See if we can statically evaluate the first test (i.e. index < offset)
    // and optimize the AST accordingly.
    const offsetTestPath = replacedParentPath.get(
      "test",
    ) as NodePath<t.BinaryExpression>;
    const valRes = offsetTestPath.get("left").evaluate();
    if (valRes.confident) {
      if (valRes.value === true) {
        replacedParentPath.replaceWith(t.buildUndefinedNode());
      } else {
        offsetTestPath.replaceWith(offsetTestPath.get("right"));
      }
    }
  }
}

function optimiseLengthGetter(
  path: NodePath<t.Identifier | t.JSXIdentifier>,
  argsId: t.Identifier,
  offset: number,
) {
  if (offset) {
    path.parentPath.replaceWith(
      restLength({
        ARGUMENTS: argsId,
        OFFSET: t.numericLiteral(offset),
      }),
    );
  } else {
    path.replaceWith(argsId);
  }
}

export default function convertFunctionRest(
  path: NodePath<t.Function>,
  // For callers wrapping the body in an IIFE, which is passed the parameters
  // redeclared in the body: inserts the statements initializing the rest
  // parameter (the loop building its array, then the destructuring of a rest
  // pattern) are added to this list, inserted before the IIFE, which is not
  // created here. By default, the loop is inserted before the first reference
  // to the parameter (out of loops), or at the beginning of the body.
  beforeBody?: t.Statement[],
  // The copy of `arguments` to read the rest elements from, when a parameter
  // initializer can modify the arguments object (see findArgumentsWriter).
  argsId?: t.Identifier,
  // Whether the other parameters reference the rest parameter, for callers
  // that already moved them out of the list.
  referenced?: boolean,
) {
  const { node, scope } = path;
  if (!hasRest(node)) return false;
  argsId ??= t.identifier("arguments");

  const restIndex = node.params.length - 1;
  const restPath = path.get(`params.${restIndex}.argument`) as NodePath<
    t.ArrayPattern | t.ObjectPattern | t.Identifier
  >;
  referenced ??= collectParamReferences(path).some(
    ref => ref.owner === restIndex && ref.user !== restIndex,
  );
  // Like the elements of a pattern, an identifier that the other parameters
  // reference is declared after them: they read it in its TDZ, and their
  // functions don't see the body declarations of that name.
  const isPattern = !restPath.isIdentifier() || referenced;
  // Renamed while the scope has its binding, with the body declarations
  // redeclaring it
  if (restPath.isIdentifier({ name: "arguments" })) scope.rename("arguments");

  // The statements initializing the rest parameter are inserted at the
  // beginning of this list: the body, unless it is moved into an IIFE.
  let init: t.Statement[] | undefined;

  if (!beforeBody) {
    const shadowedParams = new Set<string>();
    let needsIIFE: boolean;
    if (!isPattern) {
      // The array is built in the body, after its function declarations are
      // initialized: one redeclaring the parameter would be overwritten.
      const { name } = restPath.node;
      needsIIFE = !!scope
        .getOwnBinding(name)
        ?.constantViolations.some(violation =>
          violation.isFunctionDeclaration(),
        );
      if (needsIIFE) shadowedParams.add(name);
    } else {
      collectShadowedParamsNames(restPath, path.scope, shadowedParams);
      needsIIFE =
        // The parameters of generators are initialized when they are called,
        // not when they are first resumed.
        node.generator ||
        shadowedParams.size > 0 ||
        referencesBodyDeclaration([restPath], scope);
    }

    if (needsIIFE) {
      // The IIFE is also passed the other parameters redeclared in the body.
      const params = path.get("params");
      for (let i = 0; i < params.length - 1; i++) {
        collectShadowedParamsNames(params[i], scope, shadowedParams);
      }
      init = wrapBodyInScopeIIFE(path, shadowedParams).init;
    } else if (!isPattern) {
      // The loop building the array declares it with `var`
      declareMovedParams(path, getParamNames([restPath.node]), true);
    }
  }

  const param = restPath.node;
  node.params.pop(); // This returns 'rest'

  // The array of the rest parameter, and the declaration of its pattern (or
  // of the identifier declared after the other parameters), in the body while
  // its references to the rest parameter are collected
  let rest: t.Identifier;
  let declar: t.VariableDeclaration | undefined;
  if (isPattern) {
    rest = scope.generateUidIdentifier(
      t.isIdentifier(param) ? param.name : "ref",
    );

    // The IIFE isolates the body, and its direct eval, from the declaration.
    const kind =
      init || beforeBody
        ? "let"
        : declareMovedParams(path, getParamNames([param])).kind;
    declar = t.variableDeclaration(kind, [
      t.variableDeclarator(param, t.cloneNode(rest)),
    ]);
    init ??= getParamsInitBlock(path).node.body;
    init.unshift(declar);
    if (referenced) restInitStatements.add(declar);
  } else {
    rest = param as t.Identifier;
  }

  const paramsCount = getParamsCount(node);

  // check and optimise for extremely common cases
  const state: State = {
    fn: path,
    references: [],
    offset: paramsCount,
    outerBinding: scope.getBindingIdentifier(rest.name)!,
    candidates: [],
    name: rest.name,
    deopted: false,
  };

  path.traverse(memberExpressionOptimisationVisitor, state);

  const statementsBeforeBody: t.Statement[] =
    beforeBody && declar ? init!.splice(init!.indexOf(declar), 1) : [];

  // There are only "shorthand" references
  if (!state.deopted && !state.references.length) {
    for (const { path, cause } of state.candidates) {
      const clonedArgsId = t.cloneNode(argsId);
      switch (cause) {
        case "indexGetter":
          optimiseIndexGetter(path, clonedArgsId, state.offset);
          break;
        case "lengthGetter":
          optimiseLengthGetter(path, clonedArgsId, state.offset);
          break;
        default:
          path.replaceWith(clonedArgsId);
      }
    }
    beforeBody?.push(...statementsBeforeBody);
    return true;
  }

  state.references.push(...state.candidates.map(({ path }) => path));

  const start = t.numericLiteral(paramsCount);
  const key = scope.generateUidIdentifier("key");
  const len = scope.generateUidIdentifier("len");

  let arrKey, arrLen;
  if (paramsCount) {
    // this method has additional params, so we need to subtract
    // the index of the current argument position from the
    // position in the array that we want to populate
    arrKey = t.binaryExpression("-", t.cloneNode(key), t.cloneNode(start));

    // we need to work out the size of the array that we're
    // going to store all the rest parameters
    //
    // we need to add a check to avoid constructing the array
    // with <0 if there are less arguments than params as it'll
    // cause an error
    arrLen = t.conditionalExpression(
      t.binaryExpression(">", t.cloneNode(len), t.cloneNode(start)),
      t.binaryExpression("-", t.cloneNode(len), t.cloneNode(start)),
      t.numericLiteral(0),
    );
  } else {
    arrKey = t.identifier(key.name);
    arrLen = t.identifier(len.name);
  }

  const loop = buildRest({
    ARGUMENTS: argsId,
    ARRAY_KEY: arrKey,
    ARRAY_LEN: arrLen,
    START: start,
    ARRAY: rest,
    KEY: key,
    LEN: len,
  });
  if (referenced) restInitStatements.add(loop);

  if (beforeBody) {
    beforeBody.push(loop, ...statementsBeforeBody);
  } else if (state.deopted) {
    (init ?? getParamsInitBlock(path).node.body).unshift(loop);
  } else {
    let target = path
      .getEarliestCommonAncestorFrom(state.references)
      .getStatementParent();

    // don't perform the allocation inside a loop
    target.findParent(path => {
      if (path.isLoop()) {
        target = path;
      } else {
        // Stop crawling up if this is a function.
        return path.isFunction();
      }
      return false;
    });

    target.insertBefore(loop);
  }

  return true;
}
