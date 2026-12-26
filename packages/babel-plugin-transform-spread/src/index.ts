import { declare } from "@babel/helper-plugin-utils";
import { transformOptionalChain } from "@babel/helper-optional-chaining";
import { skipTransparentExprWrappers } from "@babel/helper-skip-transparent-expression-wrappers";
import { types as t, template } from "@babel/core";
import type { NodePath, Scope } from "@babel/core";

type ListElement = t.SpreadElement | t.Expression | null;

export interface Options {
  allowArrayLike?: boolean;
  /** @deprecated Use the `iterableIsArray` assumption instead. */
  loose?: boolean;
}

export default declare((api, options: Options) => {
  api.assertVersion(REQUIRED_VERSION("^7.0.0-0 || ^8.0.0"));

  if ("loose" in options) {
    console.warn(
      "@babel/plugin-transform-spread: The 'loose' option has been deprecated, " +
        "use the `iterableIsArray` assumption instead (https://babeljs.io/assumptions).",
    );
  }

  const iterableIsArray = api.assumption("iterableIsArray") ?? options.loose;
  const arrayLikeIsIterable =
    options.allowArrayLike ?? api.assumption("arrayLikeIsIterable");
  const optionalChainAssumptions = {
    noDocumentAll: api.assumption("noDocumentAll") ?? false,
    pureGetters: api.assumption("pureGetters") ?? false,
  };

  function memoise(
    node: t.Expression | t.Super,
    scope: Scope,
  ): [value: t.Expression | t.Super, ref: t.Expression | t.Super] {
    const id = scope.maybeGenerateMemoised(node);
    if (!id) return [node, t.cloneNode(node)];
    // node must not be Super when `id` is an identifier
    return [
      t.assignmentExpression("=", id, node as t.Expression),
      t.cloneNode(id),
    ];
  }

  function mayHaveHoles(init: t.Node | null | undefined): boolean {
    if (t.isArrayExpression(init)) return init.elements.includes(null);
    return (
      (t.isCallExpression(init) || t.isNewExpression(init)) &&
      t.isIdentifier(init.callee, { name: "Array" }) &&
      init.arguments.length === 1
    );
  }

  function isWrittenThrough(ref: NodePath): boolean {
    const member = ref.parentPath;
    if (!member?.isMemberExpression({ object: ref.node })) return false;
    if (
      !member.node.computed &&
      !t.isIdentifier(member.node.property, { name: "length" })
    ) {
      return false;
    }
    const { parent } = member;
    return (
      !t.isReferenced(member.node, parent, member.parentPath.parent) ||
      t.isUpdateExpression(parent) ||
      t.isUnaryExpression(parent, { operator: "delete" }) ||
      t.isForXStatement(parent, { left: member.node })
    );
  }

  function isConstantArray(node: t.Expression, scope: Scope): boolean {
    if (!t.isIdentifier(node)) return false;
    const binding = scope.getBinding(node.name);
    return Boolean(binding?.constant && binding.path.isGenericType("Array"));
  }

  const buildRestLoop = template.statement(`
    for (var LEN = arguments.length, ARRAY = new Array(ARRAY_LEN), KEY = START;
         KEY < LEN;
         KEY++) {
      ARRAY[ARRAY_KEY] = arguments[KEY];
    }
  `);

  function isRestLoop(loop: t.Node, array: t.Identifier): boolean {
    if (!t.isForStatement(loop) || !t.isVariableDeclaration(loop.init)) {
      return false;
    }
    const [len, arr, key] = loop.init.declarations;
    if (
      arr?.id !== array ||
      !t.isIdentifier(len?.id) ||
      !t.isIdentifier(key?.id) ||
      !t.isNumericLiteral(key.init)
    ) {
      return false;
    }
    const start = key.init;
    const LEN = len.id;
    const KEY = key.id;
    const expected = buildRestLoop({
      LEN: t.cloneNode(LEN),
      ARRAY: t.cloneNode(array),
      KEY: t.cloneNode(KEY),
      START: t.cloneNode(start),
      ARRAY_LEN: start.value
        ? t.conditionalExpression(
            t.binaryExpression(">", t.cloneNode(LEN), t.cloneNode(start)),
            t.binaryExpression("-", t.cloneNode(LEN), t.cloneNode(start)),
            t.numericLiteral(0),
          )
        : t.cloneNode(LEN),
      ARRAY_KEY: start.value
        ? t.binaryExpression("-", t.cloneNode(KEY), t.cloneNode(start))
        : t.cloneNode(KEY),
    });
    return t.isNodesEquivalent(loop, expected);
  }

  function isDenseConstantArray(node: t.Expression, scope: Scope): boolean {
    if (!isConstantArray(node, scope)) return false;
    const binding = scope.getBinding((node as t.Identifier).name)!;
    const loop = binding.path.parentPath?.parentPath;
    if (loop && isRestLoop(loop.node, binding.identifier)) {
      return binding.referencePaths.every(
        ref => loop.isAncestor(ref) || !isWrittenThrough(ref),
      );
    }
    return (
      !(
        binding.path.isVariableDeclarator() &&
        mayHaveHoles(binding.path.node.init)
      ) && !binding.referencePaths.some(isWrittenThrough)
    );
  }

  function isPureElement(prop: ListElement, scope: Scope): boolean {
    if (prop === null) return true;
    if (t.isSpreadElement(prop)) {
      const { argument } = prop;
      return (
        Boolean(iterableIsArray && scope.isPure(argument)) ||
        isConstantArray(argument, scope) ||
        (t.isArrayExpression(argument) && scope.isPure(argument))
      );
    }
    return scope.isPure(prop);
  }

  function getSpreadLiteral(
    spread: t.SpreadElement,
    scope: Scope,
    hasLaterSideEffects: boolean,
    inArray: boolean,
  ): t.Expression {
    if (
      iterableIsArray &&
      !t.isIdentifier(spread.argument, { name: "arguments" })
    ) {
      if (hasLaterSideEffects && !t.isArrayExpression(spread.argument)) {
        return t.callExpression(
          t.memberExpression(spread.argument, t.identifier("slice")),
          [],
        );
      }
      return spread.argument;
    } else {
      const node = spread.argument;

      if (
        inArray
          ? isDenseConstantArray(node, scope)
          : isConstantArray(node, scope)
      ) {
        if (!hasLaterSideEffects) return node;
        return t.callExpression(scope.path.hub.addHelper("toConsumableArray"), [
          node,
        ]);
      }

      if (t.isArrayExpression(node)) {
        return node;
      }

      if (t.isIdentifier(node, { name: "arguments" })) {
        return template.expression.ast`
          Array.prototype.slice.call(${node})
        `;
      }

      const args = [node];
      let helperName = "toConsumableArray";

      if (arrayLikeIsIterable) {
        args.unshift(scope.path.hub.addHelper(helperName));
        helperName = "maybeArrayLike";
      }

      return t.callExpression(scope.path.hub.addHelper(helperName), args);
    }
  }

  function hasSpread(nodes: (t.Node | null)[]): boolean {
    for (let i = 0; i < nodes.length; i++) {
      if (t.isSpreadElement(nodes[i])) {
        return true;
      }
    }
    return false;
  }

  function push(_props: ListElement[], nodes: t.Expression[]) {
    if (!_props.length) return _props;
    nodes.push(t.arrayExpression(_props));
    return [];
  }

  function build(
    props: ListElement[],
    scope: Scope,
    inArray: boolean,
  ): t.Expression[] {
    const nodes: t.Expression[] = [];
    let _props: ListElement[] = [];
    let lastImpureIndex = -1;

    for (let i = props.length - 1; i >= 0; i--) {
      if (!isPureElement(props[i], scope)) {
        lastImpureIndex = i;
        break;
      }
    }

    for (let i = 0; i < props.length; i++) {
      const prop = props[i];
      if (t.isSpreadElement(prop)) {
        _props = push(_props, nodes);
        const spreadLiteral = getSpreadLiteral(
          prop,
          scope,
          i < lastImpureIndex,
          inArray,
        );

        if (t.isArrayExpression(spreadLiteral)) {
          spreadLiteral.elements = spreadLiteral.elements.map(
            el => el ?? t.buildUndefinedNode(),
          );
        }

        nodes.push(spreadLiteral);
      } else {
        _props.push(prop);
      }
    }

    push(_props, nodes);

    return nodes;
  }

  return {
    name: "transform-spread",

    visitor: {
      ArrayExpression(path): void {
        const { node, scope } = path;
        const elements = node.elements;
        if (!hasSpread(elements)) return;

        const nodes = build(elements, scope, true);
        let first = nodes[0];

        // If there is only one element in the ArrayExpression and
        // the element was transformed (Array.prototype.slice.call or toConsumableArray)
        // we know that the transformed code already takes care of cloning the array.
        // So we can simply return that element.
        if (
          nodes.length === 1 &&
          first !== (elements[0] as t.SpreadElement).argument
        ) {
          path.replaceWith(first);
          return;
        }

        // If the first element is a ArrayExpression we can directly call
        // concat on it.
        // `[..].concat(..)`
        // If not then we have to use `[].concat(arr)` and not `arr.concat`
        // because `arr` could be extended/modified (e.g. Immutable) and we do not know exactly
        // what concat would produce.
        if (!t.isArrayExpression(first)) {
          first = t.arrayExpression([]);
        } else {
          nodes.shift();
        }

        path.replaceWith(
          t.callExpression(
            t.memberExpression(first, t.identifier("concat")),
            nodes,
          ),
        );
      },
      CallExpression(path): void {
        const { node, scope } = path;

        const args = node.arguments as ListElement[];
        if (!hasSpread(args)) return;
        const calleePath = skipTransparentExprWrappers(
          path.get("callee") as NodePath<t.Expression>,
        );
        if (calleePath.isSuper()) {
          // NOTE: spread and classes have almost the same compat data, so this is very unlikely to happen in practice.
          throw path.buildCodeFrameError(
            "It's not possible to compile spread arguments in `super()` without compiling classes.\n" +
              "Please add '@babel/plugin-transform-classes' to your Babel configuration.",
          );
        }
        let contextLiteral: t.Expression | t.Super = t.buildUndefinedNode();
        node.arguments = [];

        let nodes: t.Expression[];
        if (
          args.length === 1 &&
          t.isIdentifier((args[0] as t.SpreadElement).argument, {
            name: "arguments",
          })
        ) {
          nodes = [(args[0] as t.SpreadElement).argument];
        } else {
          nodes = build(args, scope, false);
        }

        const first = nodes.shift()!;
        if (nodes.length) {
          node.arguments.push(
            t.callExpression(
              t.memberExpression(first, t.identifier("concat")),
              nodes,
            ),
          );
        } else {
          node.arguments.push(first);
        }

        const callee = calleePath.node as
          t.MemberExpression | t.OptionalMemberExpression;

        if (t.isOptionalMemberExpression(callee) && !callee.optional) {
          // `(a?.b.c)(...d)` calls `c` with `a.b` as its receiver. Memoising
          // `a?.b` would end the optional chain, so that a nullish `a` would
          // throw when reading `.c` before `d` is evaluated. Lower the chain
          // and memoise the receiver in its last link instead:
          // `(_a = a) === null || _a === void 0 ? void 0 : (_a$b = _a.b).c`
          transformOptionalChain(
            calleePath as NodePath<t.OptionalMemberExpression>,
            optionalChainAssumptions,
            {
              wrapLast(value) {
                const member = value as t.MemberExpression;
                [member.object, contextLiteral] = memoise(member.object, scope);
                return member;
              },
            },
          );
        } else if (
          t.isMemberExpression(callee) ||
          // `(a?.b)(...c)` also calls `b` with `a` as its receiver
          t.isOptionalMemberExpression(callee)
        ) {
          const [object, receiver] = memoise(callee.object, scope);
          callee.object = object;
          contextLiteral = receiver;
        }

        if (t.isSuper(contextLiteral)) {
          contextLiteral = t.thisExpression();
        }

        // callee.apply(...) reads .apply from a nullish callee before the
        // arguments are evaluated, while the callSpread helper throws only
        // after the callee and arguments are evaluated.
        // The difference is only observed when the arguments have side
        // effects: the context is either already evaluated as part of the
        // callee or side-effect-free, so we only need to check the arguments.
        // We use the original callee here, to preserve any types/parentheses.
        const isPureArg = (arg: t.Node) =>
          t.isIdentifier(arg, { name: "arguments" }) || scope.isPure(arg);
        if (
          args.every(arg =>
            t.isSpreadElement(arg) ? isPureArg(arg.argument) : isPureArg(arg!),
          ) ||
          !this.availableHelper("callSpread")
        ) {
          node.callee = t.memberExpression(
            node.callee as t.Expression,
            t.identifier("apply"),
          );
          node.arguments.unshift(t.cloneNode(contextLiteral));
        } else {
          node.arguments.unshift(
            node.callee as t.Expression,
            t.cloneNode(contextLiteral),
          );
          node.callee = this.addHelper("callSpread");
        }
      },

      NewExpression(path): void {
        const { node, scope } = path;
        if (!hasSpread(node.arguments)) return;

        const nodes = build(node.arguments as ListElement[], scope, false);

        const first = nodes.shift()!;

        let args: t.Expression;
        if (nodes.length) {
          args = t.callExpression(
            t.memberExpression(first, t.identifier("concat")),
            nodes,
          );
        } else {
          args = first;
        }

        path.replaceWith(
          t.callExpression(path.hub.addHelper("construct"), [
            node.callee as t.Expression,
            args,
          ]),
        );
      },
    },
  };
});
