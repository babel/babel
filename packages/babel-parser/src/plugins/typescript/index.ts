/* eslint sort-keys: "error" */

import type State from "../../tokenizer/state.ts";
import {
  tokenIsAssignment,
  tokenIsIdentifier,
  tokenIsLiteralPropertyName,
  tokenIsTSDeclarationStart,
  tokenIsTSTypeOperator,
  tokenOperatorPrecedence,
  tokenIsKeywordOrIdentifier,
  tt,
  type TokenType,
  tokenIsTemplate,
  tokenCanStartExpression,
} from "../../tokenizer/types.ts";
import { types as tc } from "../../tokenizer/context.ts";
import type * as N from "../../types.ts";
import type { Position } from "../../util/location.ts";
import { createPositionWithColumnOffset } from "../../util/location.ts";
import type Parser from "../../parser/index.ts";
import { ScopeFlag, BindingFlag } from "../../util/scopeflags.ts";
import TypeScriptScopeHandler from "./scope.ts";
import * as charCodes from "charcodes";
import type { ExpressionErrors } from "../../parser/util.ts";
import { ParseStatementFlag } from "../../parser/statement.ts";
import { ParamKind } from "../../util/production-parameter.ts";
import {
  Errors,
  type ParseError,
  ParseErrorEnum,
  type ParseErrorTemplates,
} from "../../parse-error.ts";
import type { Undone } from "../../parser/node.ts";
import type { ClassWithMixin, IJSXParserMixin } from "../jsx/index.ts";
import { ParseBindingListFlags } from "../../parser/lval.ts";
import { OptionFlags } from "../../options.ts";
import { isIdentifierChar, isIdentifierStart } from "../../util/identifier.ts";
import { hasNewLine } from "../../util/whitespace.ts";

const keywordAndTSRelationalOperator = /in(?:stanceof)?|as|satisfies/y;

type TsModifier =
  | "readonly"
  | "abstract"
  | "declare"
  | "static"
  | "override"
  | "const"
  | N.Accessibility
  | N.VarianceAnnotations;

function nonNull<T>(x?: T | null): T {
  if (x == null) {
    throw new Error(`Unexpected ${x} value.`);
  }
  return x;
}

function assert(x: boolean): void {
  if (!x) {
    throw new Error("Assert fail");
  }
}

type ParsingContext =
  | "EnumMembers"
  | "HeritageClauseElement"
  | "TupleElementTypes"
  | "TypeMembers"
  | "TypeParametersOrArguments";

type ModifierBase = {
  accessibility?: N.Accessibility;
} & Partial<Record<TsModifier, boolean | undefined | null>>;

export const TSErrorTemplates = {
  AbstractMethodHasImplementation: ({ methodName }: { methodName: string }) =>
    `Method '${methodName}' cannot have an implementation because it is marked abstract.`,
  AbstractPropertyHasInitializer: ({
    propertyName,
  }: {
    propertyName: string;
  }) =>
    `Property '${propertyName}' cannot have an initializer because it is marked abstract.`,
  AccessorCannotBeOptional:
    "An 'accessor' property cannot be declared optional.",
  AccessorCannotDeclareThisParameter:
    "'get' and 'set' accessors cannot declare 'this' parameters.",
  AccessorCannotHaveTypeParameters: "An accessor cannot have type parameters.",
  ClassMethodHasDeclare: "Class methods cannot have the 'declare' modifier.",
  ClassMethodHasReadonly: "Class methods cannot have the 'readonly' modifier.",
  ConstInitializerMustBeStringOrNumericLiteralOrLiteralEnumReference:
    "A 'const' initializer in an ambient context must be a string or numeric literal or literal enum reference.",
  ConstructorHasTypeParameters:
    "Type parameters cannot appear on a constructor declaration.",
  DeclaratorDefiniteAssertionRequiresTypeAnnotation:
    "Declarations with definite assignment assertions must also have type annotations.",
  DeclaratorDefiniteAssertionWithInitializer:
    "Declarations with initializers cannot also have definite assignment assertions.",
  DeclareAccessor: ({ kind }: { kind: "get" | "set" }) =>
    `'declare' is not allowed in ${kind}ters.`,
  DeclareClassFieldHasInitializer:
    "Initializers are not allowed in ambient contexts.",
  DeclareFunctionHasImplementation:
    "An implementation cannot be declared in ambient contexts.",
  DecoratorAbstractMethod: ({
    kind,
  }: {
    kind: "abstract method" | "abstract field" | "declare field";
  }) =>
    `Decorators can't be used with ${kind.startsWith("a") ? "an" : "a"} ${kind}.`,
  DuplicateAccessibilityModifier: ({
    modifier,
  }: {
    modifier: N.Accessibility;
  }) => `Accessibility modifier already seen: '${modifier}'.`,
  DuplicateModifier: ({ modifier }: { modifier: TsModifier }) =>
    `Duplicate modifier: '${modifier}'.`,
  // `token` matches the terminology used by typescript:
  // https://github.com/microsoft/TypeScript/blob/main/src/compiler/types.ts#L2915
  EmptyHeritageClauseType: ({ token }: { token: "extends" | "implements" }) =>
    `'${token}' list cannot be empty.`,
  EmptyNamespaceName: "Namespace must be given a name.",
  EmptyTypeArguments: "Type argument list cannot be empty.",
  EmptyTypeParameters: "Type parameter list cannot be empty.",
  ExpectedAmbientAfterExportDeclare:
    "'export declare' must be followed by an ambient declaration.",
  ExportAssignmentInTSNamespace:
    "An export assignment cannot be used in a namespace.",
  ExportInTSNamespace: "Export declarations are not permitted in a namespace.",
  ImportAliasHasImportType: "An import alias can not use 'import type'.",
  ImportInTSNamespace:
    "Import declarations in a namespace cannot reference a module.",
  IncompatibleModifiers: ({
    modifiers,
  }: {
    modifiers: [TsModifier, TsModifier];
  }) =>
    `'${modifiers[0]}' modifier cannot be used with '${modifiers[1]}' modifier.`,
  IndexSignatureHasAbstract:
    "Index signatures cannot have the 'abstract' modifier.",
  IndexSignatureHasAccessibility: ({
    modifier,
  }: {
    modifier: N.Accessibility;
  }) =>
    `Index signatures cannot have an accessibility modifier ('${modifier}').`,
  IndexSignatureHasDeclare:
    "Index signatures cannot have the 'declare' modifier.",
  IndexSignatureHasOverride:
    "'override' modifier cannot appear on an index signature.",
  IndexSignatureHasStatic:
    "Index signatures cannot have the 'static' modifier.",
  InferNotAllowed:
    "'infer' declarations are only permitted in the 'extends' clause of a conditional type.",
  InitializerNotAllowedInAmbientContext:
    "Initializers are not allowed in ambient contexts.",
  InlineModuleDeclarationMustUseString:
    "`module ... {}` declarations must have a string name. Use `namespace ... {}` instead.",
  InvalidHeritageClauseType: ({ token }: { token: "extends" | "implements" }) =>
    `'${token}' list can only include identifiers or qualified-names with optional type arguments.`,
  InvalidModifierOnAwaitUsingDeclaration: (modifier: TsModifier) =>
    `'${modifier}' modifier cannot appear on an await using declaration.`,
  InvalidModifierOnTypeMember: ({ modifier }: { modifier: TsModifier }) =>
    `'${modifier}' modifier cannot appear on a type member.`,
  InvalidModifierOnTypeParameter: ({ modifier }: { modifier: TsModifier }) =>
    `'${modifier}' modifier cannot appear on a type parameter.`,
  InvalidModifierOnTypeParameterPositions: ({
    modifier,
  }: {
    modifier: TsModifier;
  }) =>
    `'${modifier}' modifier can only appear on a type parameter of a class, interface or type alias.`,

  InvalidModifierOnUsingDeclaration: (modifier: TsModifier) =>
    `'${modifier}' modifier cannot appear on a using declaration.`,
  InvalidModifiersOrder: ({
    orderedModifiers,
  }: {
    orderedModifiers: [TsModifier, TsModifier];
  }) =>
    `'${orderedModifiers[0]}' modifier must precede '${orderedModifiers[1]}' modifier.`,
  InvalidNamespaceName: (value: string | number) =>
    `Namespace name cannot be '${value}'.`,
  InvalidPropertyAccessAfterInstantiationExpression:
    "Invalid property access after an instantiation expression. " +
    "You can either wrap the instantiation expression in parentheses, or delete the type arguments.",
  InvalidTupleMemberLabel:
    "Tuple members must be labeled with a simple identifier.",
  MissingInterfaceName:
    "'interface' declarations must be followed by an identifier.",
  NamespaceExportInTSNamespace:
    "Global module exports may only appear at top level.",
  NonAbstractClassHasAbstractMethod:
    "Abstract methods can only appear within an abstract class.",
  NonClassMethodPropertyHasAbstractModifier:
    "'abstract' modifier can only appear on a class, method, or property declaration.",
  OptionalTypeBeforeRequired:
    "A required element cannot follow an optional element.",
  OverrideNotInSubClass:
    "This member cannot have an 'override' modifier because its containing class does not extend another class.",
  PatternIsOptional:
    "A binding pattern parameter cannot be optional in an implementation signature.",
  PrivateElementHasAbstract:
    "Private elements cannot have the 'abstract' modifier.",
  PrivateElementHasAccessibility: ({
    modifier,
  }: {
    modifier: N.Accessibility;
  }) =>
    `Private elements cannot have an accessibility modifier ('${modifier}').`,
  ReadonlyForMethodSignature:
    "'readonly' modifier can only appear on a property declaration or index signature.",
  ReservedArrowTypeParam:
    "This syntax is reserved in files with the .mts or .cts extension. Add a trailing comma, as in `<T,>() => ...`.",
  ReservedTypeAssertion:
    "This syntax is reserved in files with the .mts or .cts extension. Use an `as` expression instead.",
  SetAccessorCannotHaveOptionalParameter:
    "A 'set' accessor cannot have an optional parameter.",
  SetAccessorCannotHaveRestParameter:
    "A 'set' accessor cannot have rest parameter.",
  SetAccessorCannotHaveReturnType:
    "A 'set' accessor cannot have a return type annotation.",
  SingleTypeParameterWithoutTrailingComma: ({
    typeParameterName,
  }: {
    typeParameterName: string;
  }) =>
    `Single type parameter ${typeParameterName} should have a trailing comma. Example usage: <${typeParameterName},>.`,
  StaticBlockCannotHaveModifier:
    "Static class blocks cannot have any modifier.",
  TupleOptionalAfterType:
    "A labeled tuple optional element must be declared using a question mark after the name and before the colon (`name?: type`), rather than after the type (`name: type?`).",
  TypeAnnotationAfterAssign:
    "Type annotations must come before default assignments, e.g. instead of `age = 25: number` use `age: number = 25`.",
  TypeImportCannotSpecifyDefaultAndNamed:
    "A type-only import can specify a default import or named bindings, but not both.",
  TypeModifierIsUsedInTypeExports:
    "The 'type' modifier cannot be used on a named export when 'export type' is used on its export statement.",
  TypeModifierIsUsedInTypeImports:
    "The 'type' modifier cannot be used on a named import when 'import type' is used on its import statement.",
  UnexpectedParameterInitializer:
    "A parameter initializer is only allowed in a function or constructor implementation.",
  UnexpectedParameterModifier:
    "A parameter property is only allowed in a constructor implementation.",
  UnexpectedReadonly:
    "'readonly' type modifier is only permitted on array and tuple literal types.",
  UnexpectedTypeAnnotation: "Did not expect a type annotation here.",
  UnexpectedTypeCastInParameter: "Unexpected type cast in parameter position.",
  UnexpectedTypeDeclaration: (type: "interface" | "type") =>
    `'${type}' declarations can only be declared inside a block.`,
  UnsupportedImportTypeArgument:
    "Argument in a type import must be a string literal.",
  UnsupportedParameterPropertyKind:
    "A parameter property may not be declared using a binding pattern.",
  UnsupportedSignatureParameterKind: ({ type }: { type: string }) =>
    `Name in a signature must be an Identifier, ObjectPattern or ArrayPattern, instead got ${type}.`,
  UsingDeclarationInAmbientContext: (kind: "using" | "await using") =>
    `'${kind}' declarations are not allowed in ambient contexts.`,
} satisfies ParseErrorTemplates;

const TSErrors = ParseErrorEnum`typescript`(TSErrorTemplates);

// Doesn't handle "void" or "null" because those are keywords, not identifiers.
// It also doesn't handle "intrinsic", since usually it's not a keyword.
function keywordTypeFromName(value: string): N.TSKeywordTypeType | undefined {
  switch (value) {
    case "any":
      return "TSAnyKeyword";
    case "boolean":
      return "TSBooleanKeyword";
    case "bigint":
      return "TSBigIntKeyword";
    case "never":
      return "TSNeverKeyword";
    case "number":
      return "TSNumberKeyword";
    case "object":
      return "TSObjectKeyword";
    case "string":
      return "TSStringKeyword";
    case "symbol":
      return "TSSymbolKeyword";
    case "undefined":
      return "TSUndefinedKeyword";
    case "unknown":
      return "TSUnknownKeyword";
    default:
      return undefined;
  }
}

function tsIsAccessModifier(modifier: string): modifier is N.Accessibility {
  return (
    modifier === "private" || modifier === "public" || modifier === "protected"
  );
}

function tsIsVarianceAnnotations(
  modifier: string,
): modifier is N.VarianceAnnotations {
  return modifier === "in" || modifier === "out";
}

function tsTokenCanFollowModifier(type: TokenType): boolean {
  return (
    type === tt.bracketL ||
    type === tt.braceL ||
    type === tt.star ||
    type === tt.ellipsis ||
    type === tt.privateName ||
    tokenIsLiteralPropertyName(type)
  );
}

function tsIsEntityName(
  node: N.Expression | N.Super | N.Import,
): node is N.MemberExpression | N.Identifier | N.TSInstantiationExpression {
  if (node.extra?.parenthesized) {
    return false;
  }
  switch (node.type) {
    case "Identifier":
      return true;
    case "MemberExpression":
      return !node.computed && tsIsEntityName(node.object);
    case "TSInstantiationExpression":
      return tsIsEntityName(node.expression);
    default:
      return false;
  }
}

/**
 * Whether the node is a type cast, which is a valid assignment target but not
 * a valid binding, e.g. `a as T`, `a satisfies T`, `a!` or `<T>a`.
 * Note that `TSTypeCastExpression`, i.e. `(a: T)`, is not one of them.
 */
function tsIsTypeCast(
  node: N.Node,
): node is
  | N.TSAsExpression
  | N.TSSatisfiesExpression
  | N.TSNonNullExpression
  | N.TSTypeAssertion {
  switch (node.type) {
    case "TSAsExpression":
    case "TSSatisfiesExpression":
    case "TSNonNullExpression":
    case "TSTypeAssertion":
      return true;
    default:
      return false;
  }
}

// Whether an error found while parsing an arrow function means that its
// parameters can't be parameters, as in `([(a)]): b => c`. Errors after them, or
// for parameters that are not allowed there, as in `(a, a): b => c`, still make
// it an arrow function.
function tsIsInvalidArrowParamsError(
  error: ParseError,
  returnTypeStart: number,
): boolean {
  if (error.pos >= returnTypeStart) return false;
  switch (error.reasonCode) {
    case "AwaitBindingIdentifier":
    case "AwaitExpressionFormalParameter":
    case "IllegalLanguageModeDirective":
    case "ParamDupe":
    case "StrictEvalArgumentsBinding":
    case "VarRedeclaration":
    case "YieldInParameter":
      return false;
    default:
      return true;
  }
}

// Like TypeScript's isParenthesizedArrowFunctionExpression, check if the
// first parameter of an arrow function shows that it's an arrow function
// rather than a parenthesized expression or a call: `()`, `(...a)`, `(a: T)`
// or `(a?)`. `params` can be either the arrow function's parameters, or the
// expressions they are converted from.
function tsHasUnambiguousArrowParams(
  params: readonly (N.Node | null)[] | null | undefined,
): boolean {
  if (!params?.length) return true;
  let first = params[0];
  if (
    first?.type === "AssignmentPattern" ||
    first?.type === "AssignmentExpression"
  ) {
    first = first.left;
  }
  switch (first?.type) {
    case "RestElement":
    case "SpreadElement":
      return true;
    case "TSTypeCastExpression":
      // tsc treats `({ a }: T)` as ambiguous, returns TriState.Unknown in isParenthesizedArrowFunctionExpression
      // but treats `(a: T)` and `(this: T)` as unambiguous starting an arrow function
      return (
        first.expression.type === "Identifier" ||
        first.expression.type === "ThisExpression"
      );
    case "Identifier":
      return !!first.typeAnnotation || !!first.optional;
    default:
      return false;
  }
}

export const enum tsParseEntityNameFlags {
  NONE = 0b000,
  ALLOW_RESERVED_WORDS = 0b001,
  LEADING_THIS_AS_IDENTIFIER = 0b010,
  ALLOW_PRIVATE_NAMES = 0b100,
}

const ClassMemberModifiers = buildModifiersMap(
  [
    "declare",
    "private",
    "public",
    "protected",
    "override",
    "abstract",
    "readonly",
    "static",
  ],
  ["in", "out"],
);

const IndexSignatureModifiers = buildModifiersMap(
  ["readonly"],
  [
    "declare",
    "abstract",
    "private",
    "protected",
    "public",
    "static",
    "override",
  ],
);

const BindingElementModifiers = buildModifiersMap([
  "public",
  "private",
  "protected",
  "override",
  "readonly",
]);

const AccessModifiers = buildModifiersMap([
  "private",
  "public",
  "protected",
]) as Map<N.Accessibility, boolean>;

type ParseTypeParameter = (
  this: InstanceType<ReturnType<typeof typescript>>,
) => N.TSTypeParameter;

function createTypeParameterParser(
  allowed: TsModifier[],
  disallowed: TsModifier[],
  errorTemplate = TSErrors.InvalidModifierOnTypeParameter,
): ParseTypeParameter {
  const modifiers = buildModifiersMap(allowed, disallowed);
  return function () {
    const node = this.startNode<N.TSTypeParameter>();
    this.tsParseModifiers(modifiers, errorTemplate, node);
    node.name = this.tsParseTypeParameterName();
    node.constraint = this.tsEatThenParseType(tt._extends);
    node.default = this.tsEatThenParseType(tt.eq);
    return this.finishNode(node, "TSTypeParameter");
  };
}

const disallowedTypeParameterModifiers: TsModifier[] = [
  "public",
  "private",
  "protected",
  "readonly",
  "declare",
  "abstract",
  "override",
];

const parseInOutTypeParameter = createTypeParameterParser(
  ["in", "out"],
  ["const", ...disallowedTypeParameterModifiers],
);
const parseConstTypeParameter = createTypeParameterParser(
  ["const"],
  ["in", "out"],
  TSErrors.InvalidModifierOnTypeParameterPositions,
);
const parseInOutConstTypeParameter = createTypeParameterParser(
  ["in", "out", "const"],
  disallowedTypeParameterModifiers,
);

export default function typescript(
  superClass: ClassWithMixin<typeof Parser, IJSXParserMixin>,
) {
  return class TypeScriptParserMixin extends superClass implements Parser {
    declare scope: TypeScriptScopeHandler;
    getScopeHandler(): new (...args: any) => TypeScriptScopeHandler {
      return TypeScriptScopeHandler;
    }

    // The number of the classes and structs being parsed, including their
    // heritage and type parameters.
    tsClassDepth = 0;

    tsIsIdentifier(): boolean {
      // TODO: actually a bit more complex in TypeScript, but shouldn't matter.
      // See https://github.com/Microsoft/TypeScript/issues/15008
      return tokenIsIdentifier(this.state.type);
    }

    /** Parses a modifier matching one the given modifier names. */
    tsParseModifier<T extends TsModifier>(
      modifiers: Map<T, boolean>,
      stopOnStartOfClassStaticBlock?: boolean,
      hasSeenStaticModifier?: boolean | null,
    ): T | undefined | null {
      if (
        !tokenIsIdentifier(this.state.type) &&
        this.state.type !== tt._in &&
        this.state.type !== tt._const
      ) {
        return;
      }

      const modifier = this.state.value;
      if (modifiers.has(modifier)) {
        if (hasSeenStaticModifier && this.match(tt._static)) {
          return;
        }
        if (stopOnStartOfClassStaticBlock && this.tsIsStartOfStaticBlocks()) {
          return;
        }
        const next = this.lookahead();
        if (
          !tsTokenCanFollowModifier(next.type) ||
          (!this.match(tt._static) &&
            hasNewLine(this.input, this.state.end, next.start))
        ) {
          return;
        }

        // Report lexer errors in the following token before the escaped modifier.
        const escapedKeywordLoc =
          this.state.containsEsc && !tokenIsIdentifier(this.state.type)
            ? this.state.startLoc
            : null;
        if (escapedKeywordLoc) this.state.containsEsc = false;
        this.next();
        if (escapedKeywordLoc) {
          this.raise(Errors.InvalidEscapedReservedWord, escapedKeywordLoc, {
            reservedWord: modifier,
          });
        }
        return modifier;
      }
    }

    /** Parses a list of modifiers, in any order.
     *  If you need a specific order, you must call this function multiple times:
     *    this.tsParseModifiers({ modified: node, allowedModifiers: ["public"] });
     *    this.tsParseModifiers({ modified: node, allowedModifiers: ["abstract", "readonly"] });
     */
    tsParseModifiers<N extends ModifierBase>(
      modifiers: Map<TsModifier, boolean>,
      errorTemplate: typeof TSErrors.InvalidModifierOnTypeMember = TSErrors.InvalidModifierOnTypeMember,
      modified: N,
      stopOnStartOfClassStaticBlock: boolean = false,
    ): void {
      const enforceOrder = (
        loc: Position,
        modifier: TsModifier,
        before: TsModifier,
        after: TsModifier,
      ) => {
        if (modifier === before && modified[after]) {
          this.raise(TSErrors.InvalidModifiersOrder, loc, {
            orderedModifiers: [before, after],
          });
        }
      };
      const incompatible = (
        loc: Position,
        modifier: TsModifier,
        mod1: TsModifier,
        mod2: TsModifier,
      ) => {
        if (
          (modified[mod1] && modifier === mod2) ||
          (modified[mod2] && modifier === mod1)
        ) {
          this.raise(TSErrors.IncompatibleModifiers, loc, {
            modifiers: [mod1, mod2],
          });
        }
      };

      for (;;) {
        const { startLoc } = this.state;
        const modifier: TsModifier | undefined | null = this.tsParseModifier(
          modifiers,
          stopOnStartOfClassStaticBlock,
          modified.static,
        );

        if (!modifier) break;

        if (tsIsAccessModifier(modifier)) {
          if (modified.accessibility) {
            this.raise(TSErrors.DuplicateAccessibilityModifier, startLoc, {
              modifier,
            });
          } else {
            enforceOrder(startLoc, modifier, modifier, "override");
            enforceOrder(startLoc, modifier, modifier, "static");
            enforceOrder(startLoc, modifier, modifier, "readonly");

            modified.accessibility = modifier;
          }
        } else if (tsIsVarianceAnnotations(modifier)) {
          if (modified[modifier]) {
            this.raise(TSErrors.DuplicateModifier, startLoc, { modifier });
          }
          modified[modifier] = true;

          enforceOrder(startLoc, modifier, "in", "out");
        } else {
          if (Object.hasOwn(modified, modifier)) {
            this.raise(TSErrors.DuplicateModifier, startLoc, { modifier });
          } else {
            enforceOrder(startLoc, modifier, "static", "readonly");
            enforceOrder(startLoc, modifier, "static", "override");
            enforceOrder(startLoc, modifier, "override", "readonly");
            enforceOrder(startLoc, modifier, "abstract", "override");

            incompatible(startLoc, modifier, "declare", "override");
            incompatible(startLoc, modifier, "static", "abstract");
          }
          modified[modifier] = true;
        }

        if (!modifiers.get(modifier)) {
          this.raise(errorTemplate, startLoc, {
            modifier,
          });
        }
      }
    }

    tsIsListTerminator(kind: ParsingContext): boolean {
      switch (kind) {
        case "EnumMembers":
        case "TypeMembers":
          return this.match(tt.braceR);
        case "HeritageClauseElement":
          return this.match(tt.braceL);
        case "TupleElementTypes":
          return this.match(tt.bracketR);
        case "TypeParametersOrArguments":
          return this.match(tt.gt);
      }
    }

    tsParseList<T extends N.Node>(
      kind: ParsingContext,
      parseElement: (this: this) => T,
    ): T[] {
      const result: T[] = [];
      while (!this.tsIsListTerminator(kind)) {
        // Skipping "parseListElement" from the TS source since that's just for error handling.
        result.push(parseElement.call(this));
      }
      return result;
    }

    tsParseDelimitedList<T extends N.Node>(
      kind: ParsingContext,
      parseElement: (this: this) => T,
      refTrailingCommaPos?: {
        value: number;
      },
    ): T[] {
      return nonNull(
        this.tsParseDelimitedListWorker(
          kind,
          parseElement,
          /* expectSuccess */ true,
          refTrailingCommaPos,
        ),
      );
    }

    /**
     * If !expectSuccess, returns undefined instead of failing to parse.
     * If expectSuccess, parseElement should always return a defined value.
     */
    tsParseDelimitedListWorker<T extends N.Node>(
      kind: ParsingContext,
      parseElement: (this: this) => T | undefined,
      expectSuccess: boolean,
      refTrailingCommaPos?: {
        value: number;
      },
    ): T[] | undefined {
      const result: T[] = [];
      let trailingCommaPos = -1;

      for (;;) {
        if (this.tsIsListTerminator(kind)) {
          break;
        }
        trailingCommaPos = -1;

        const element = parseElement.call(this);
        if (element == null) {
          return undefined;
        }
        result.push(element);

        if (this.eat(tt.comma)) {
          trailingCommaPos = this.state.lastTokStartLoc!.index;
          continue;
        }

        if (this.tsIsListTerminator(kind)) {
          break;
        }

        if (expectSuccess) {
          // This will fail with an error about a missing comma
          this.expect(tt.comma);
        }
        return undefined;
      }

      if (refTrailingCommaPos) {
        refTrailingCommaPos.value = trailingCommaPos;
      }

      return result;
    }

    tsParseBracketedList<T extends N.Node>(
      kind: ParsingContext,
      parseElement: (this: this) => T,
      bracket: boolean,
      skipFirstToken: boolean,
      refTrailingCommaPos?: {
        value: number;
      },
    ): T[] {
      if (!skipFirstToken) {
        if (bracket) {
          this.expect(tt.bracketL);
        } else {
          this.expect(tt.lt);
        }
      }

      const result = this.tsParseDelimitedList(
        kind,
        parseElement,
        refTrailingCommaPos,
      );

      if (bracket) {
        this.expect(tt.bracketR);
      } else {
        this.expect(tt.gt);
      }

      return result;
    }

    tsParseImportType(): N.TSImportType {
      const node = this.startNode<N.TSImportType>();
      this.expect(tt._import);
      this.expect(tt.parenL);
      if (!this.match(tt.string)) {
        this.raise(TSErrors.UnsupportedImportTypeArgument, this.state.startLoc);

        // Consume as an non-conditional type so that we can recover from this error
        node.source = this.tsParseNonConditionalType() as any;
      } else {
        node.source = this.parseStringLiteral(this.state.value);
      }

      if (this.eat(tt.comma)) {
        node.options = this.tsParseImportTypeOptions();
      } else {
        node.options = null;
      }
      this.expect(tt.parenR);

      if (this.eat(tt.dot)) {
        // In this instance, the entity name will actually itself be a
        // qualifier, so allow it to be a reserved word as well.
        node.qualifier = this.tsParseEntityName(
          tsParseEntityNameFlags.ALLOW_RESERVED_WORDS |
            tsParseEntityNameFlags.LEADING_THIS_AS_IDENTIFIER,
        );
      }
      if (this.match(tt.lt)) {
        node.typeArguments = this.tsParseTypeArguments();
      }

      return this.finishNode(node, "TSImportType");
    }

    tsParseImportTypeOptions(): N.ObjectExpression {
      const node = this.startNode<N.ObjectExpression>();
      this.expect(tt.braceL);
      const withProperty = this.startNode<N.ObjectProperty>();
      if (this.isContextual(tt._with)) {
        // @ts-expect-error todo: method is not defined on ObjectProperty
        withProperty.method = false;
        withProperty.key = this.parseIdentifier(true);
        withProperty.computed = false;
        withProperty.shorthand = false;
      } else {
        this.unexpected(null, tt._with);
      }
      this.expect(tt.colon);
      withProperty.value = this.tsParseImportTypeWithPropertyValue();
      node.properties = [this.finishObjectProperty(withProperty)];
      this.eat(tt.comma);
      this.expect(tt.braceR);
      return this.finishNode(node, "ObjectExpression");
    }

    tsParseImportTypeWithPropertyValue(): N.ObjectExpression {
      const node = this.startNode<N.ObjectExpression>();
      const properties = [];
      this.expect(tt.braceL);
      while (!this.match(tt.braceR)) {
        const type = this.state.type;
        if (tokenIsIdentifier(type) || type === tt.string) {
          properties.push(super.parsePropertyDefinition(null));
        } else {
          this.unexpected();
        }
        this.eat(tt.comma);
      }
      node.properties = properties;
      this.next(); // eat }
      return this.finishNode(node, "ObjectExpression");
    }

    tsParseEntityName(flags: tsParseEntityNameFlags): N.TSEntityName {
      let entity: N.TSEntityName;
      if (
        flags & tsParseEntityNameFlags.ALLOW_RESERVED_WORDS &&
        this.match(tt._this)
      ) {
        if (flags & tsParseEntityNameFlags.LEADING_THIS_AS_IDENTIFIER) {
          entity = this.parseIdentifier(true);
        } else {
          const node = this.startNode<N.ThisExpression>();
          this.next();
          entity = this.finishNode(node, "ThisExpression");
        }
      } else {
        entity = this.parseIdentifier(
          !!(flags & tsParseEntityNameFlags.ALLOW_RESERVED_WORDS),
        );
      }
      while (this.eat(tt.dot)) {
        const node: Undone<N.TSQualifiedName> =
          this.startNodeAtNode<N.TSQualifiedName>(entity);
        node.left = entity;
        if (
          flags & tsParseEntityNameFlags.ALLOW_PRIVATE_NAMES &&
          this.match(tt.privateName)
        ) {
          // Like tsc, only report the private names outside of a class. The
          // type parameters and the heritage of a class can reference its
          // private names, and the type checker reports the undeclared ones.
          if (this.tsClassDepth === 0) {
            this.raise(
              Errors.InvalidPrivateFieldResolution,
              this.state.startLoc,
              { identifierName: this.state.value },
            );
          }
          node.right = this.parsePrivateName();
        } else {
          node.right = this.parseIdentifier(
            !!(flags & tsParseEntityNameFlags.ALLOW_RESERVED_WORDS),
          );
        }
        entity = this.finishNode(node, "TSQualifiedName");
      }
      return entity;
    }

    tsParseTypeReference(): N.TSTypeReference {
      const node = this.startNode<N.TSTypeReference>();
      node.typeName = this.tsParseEntityName(
        tsParseEntityNameFlags.ALLOW_RESERVED_WORDS,
      );
      if (!this.hasPrecedingLineBreak() && this.match(tt.lt)) {
        node.typeArguments = this.tsParseTypeArguments();
      }

      return this.finishNode(node, "TSTypeReference");
    }

    tsParseThisTypePredicate(lhs: N.TSThisType): N.TSTypePredicate {
      this.next();
      const node = this.startNodeAtNode<N.TSTypePredicate>(lhs);
      node.parameterName = lhs;
      node.typeAnnotation = this.tsParseTypeAnnotation(/* eatColon */ false);
      node.asserts = false;
      return this.finishNode(node, "TSTypePredicate");
    }

    tsParseThisTypeNode(): N.TSThisType {
      const node = this.startNode<N.TSThisType>();
      this.next();
      return this.finishNode(node, "TSThisType");
    }

    tsParseTypeQuery(): N.TSTypeQuery {
      const node = this.startNode<N.TSTypeQuery>();
      this.expect(tt._typeof);
      if (this.match(tt._import)) {
        node.exprName = this.tsParseImportType();
      } else {
        // `typeof this.#priv`
        node.exprName = this.tsParseEntityName(
          tsParseEntityNameFlags.ALLOW_RESERVED_WORDS |
            tsParseEntityNameFlags.ALLOW_PRIVATE_NAMES,
        );
      }

      if (!this.hasPrecedingLineBreak() && this.match(tt.lt)) {
        node.typeArguments = this.tsParseTypeArguments();
      }

      return this.finishNode(node, "TSTypeQuery");
    }

    tsTryParseTypeParameters(
      parseTypeParameter: ParseTypeParameter,
    ): N.TSTypeParameterDeclaration | undefined | null {
      if (this.match(tt.lt)) {
        return this.tsParseTypeParameters(parseTypeParameter);
      }
    }

    tsParseTypeParameters(parseTypeParameter: ParseTypeParameter) {
      const node = this.startNode<N.TSTypeParameterDeclaration>();

      if (this.match(tt.lt) || this.match(tt.jsxTagStart)) {
        this.next();
      } else {
        this.unexpected();
      }

      const refTrailingCommaPos = { value: -1 };

      node.params = this.tsParseBracketedList(
        "TypeParametersOrArguments",
        parseTypeParameter,
        /* bracket */ false,
        /* skipFirstToken */ true,
        refTrailingCommaPos,
      );
      if (node.params.length === 0) {
        this.raise(TSErrors.EmptyTypeParameters, node);
      }
      if (refTrailingCommaPos.value !== -1) {
        this.addExtra(node, "trailingComma", refTrailingCommaPos.value);
      }
      return this.finishNode(node, "TSTypeParameterDeclaration");
    }

    // Note: In TypeScript implementation we must provide `yieldContext` and `awaitContext`,
    // but here it's always false, because this is only used for types.
    tsFillSignature(
      returnToken: TokenType,
      signature: Undone<N.TSSignatureDeclaration>,
    ): void {
      // Arrow fns *must* have return token (`=>`). Normal functions can omit it.
      const returnTokenRequired = returnToken === tt.arrow;

      // https://github.com/babel/babel/issues/9231
      const paramsKey = "params";
      const returnTypeKey = "returnType";
      signature.typeParameters = this.tsTryParseTypeParameters(
        parseConstTypeParameter,
      );
      this.expect(tt.parenL);
      // @ts-expect-error todo: VoidPattern is not defined on TSSignatureDeclaration.argument
      signature[paramsKey] = this.tsParseBindingListForSignature();
      if (returnTokenRequired) {
        signature[returnTypeKey] =
          this.tsParseTypeOrTypePredicateAnnotation(returnToken);
      } else if (this.match(returnToken)) {
        signature[returnTypeKey] =
          this.tsParseTypeOrTypePredicateAnnotation(returnToken);
      }
    }

    tsParseBindingListForSignature(): (
      | N.Identifier
      | N.RestElement
      | N.ObjectPattern
      | N.ArrayPattern
      | N.VoidPattern
    )[] {
      const list = super.parseBindingList(
        tt.parenR,
        charCodes.rightParenthesis,
        ParseBindingListFlags.IS_FUNCTION_PARAMS,
      );
      for (const pattern of list) {
        const { type } = pattern;
        if (type === "AssignmentPattern" || type === "TSParameterProperty") {
          this.raise(TSErrors.UnsupportedSignatureParameterKind, pattern, {
            type,
          });
        }
      }
      return list as Exclude<
        (typeof list)[0],
        N.AssignmentPattern | N.TSParameterProperty
      >[];
    }

    tsParseTypeMemberSemicolon(): void {
      if (!this.eat(tt.comma) && !this.isLineTerminator()) {
        this.expect(tt.semi);
      }
    }

    tsParseSignatureMember(
      kind: "TSCallSignatureDeclaration" | "TSConstructSignatureDeclaration",
      node: Undone<
        N.TSCallSignatureDeclaration | N.TSConstructSignatureDeclaration
      >,
    ): N.TSCallSignatureDeclaration | N.TSConstructSignatureDeclaration {
      this.tsFillSignature(tt.colon, node);
      this.tsParseTypeMemberSemicolon();
      return this.finishNode(node, kind);
    }

    tsIsUnambiguouslyIndexSignature() {
      this.nextToken(); // Skip '['
      if (tokenIsIdentifier(this.state.type)) {
        this.nextToken();
        return this.match(tt.colon);
      }
      return false;
    }

    tsTryParseIndexSignature(
      node: Undone<N.TSIndexSignature>,
    ): N.TSIndexSignature | undefined {
      if (!(
        this.match(tt.bracketL) &&
        this.tsTokenLookAhead(this.tsIsUnambiguouslyIndexSignature)
      )) {
        return;
      }

      this.expect(tt.bracketL);
      const id = this.parseIdentifier();
      id.typeAnnotation = this.tsParseTypeAnnotation();
      this.resetEndLocation(id); // set end position to end of type

      this.expect(tt.bracketR);
      node.parameters = [id];

      const type = this.tsTryParseTypeAnnotation();
      if (type) node.typeAnnotation = type;
      this.tsParseTypeMemberSemicolon();
      return this.finishNode(node, "TSIndexSignature");
    }

    tsParsePropertyOrMethodSignature(
      node: Undone<N.TSPropertySignature | N.TSMethodSignature>,
      readonly: boolean,
    ): N.TSPropertySignature | N.TSMethodSignature {
      if (this.eat(tt.question)) node.optional = true;

      if (this.match(tt.parenL) || this.match(tt.lt)) {
        if (readonly) {
          this.raise(TSErrors.ReadonlyForMethodSignature, node);
        }
        const method = node as Undone<N.TSMethodSignature>;
        if (method.kind && this.match(tt.lt)) {
          this.raise(
            TSErrors.AccessorCannotHaveTypeParameters,
            this.state.curPosition(),
          );
        }
        this.tsFillSignature(tt.colon, method);
        this.tsParseTypeMemberSemicolon();
        if (method.kind === "get") {
          if (method.params.length > 0) {
            this.raise(Errors.BadGetterArity, this.state.curPosition());
            if (this.isThisParam(method.params[0])) {
              this.raise(
                TSErrors.AccessorCannotDeclareThisParameter,
                this.state.curPosition(),
              );
            }
          }
        } else if (method.kind === "set") {
          if (method.params.length !== 1) {
            this.raise(Errors.BadSetterArity, this.state.curPosition());
          } else {
            const firstParameter = method.params[0];
            if (this.isThisParam(firstParameter)) {
              this.raise(
                TSErrors.AccessorCannotDeclareThisParameter,
                this.state.curPosition(),
              );
            }
            if (
              firstParameter.type === "Identifier" &&
              firstParameter.optional
            ) {
              this.raise(
                TSErrors.SetAccessorCannotHaveOptionalParameter,
                this.state.curPosition(),
              );
            }
            if (firstParameter.type === "RestElement") {
              this.raise(
                TSErrors.SetAccessorCannotHaveRestParameter,
                this.state.curPosition(),
              );
            }
          }
          if (method.returnType) {
            this.raise(
              TSErrors.SetAccessorCannotHaveReturnType,
              method.returnType,
            );
          }
        } else {
          method.kind = "method";
        }
        return this.finishNode(method, "TSMethodSignature");
      } else {
        const property = node as Undone<N.TSPropertySignature>;
        if (readonly) property.readonly = true;
        const type = this.tsTryParseTypeAnnotation();
        if (type) property.typeAnnotation = type;
        this.tsParseTypeMemberSemicolon();
        return this.finishNode(property, "TSPropertySignature");
      }
    }

    tsParseTypeMember(): N.TSTypeElement {
      const node: any = this.startNode();

      if (this.match(tt.parenL) || this.match(tt.lt)) {
        return this.tsParseSignatureMember("TSCallSignatureDeclaration", node);
      }

      if (this.match(tt._new)) {
        const id = this.startNode<N.Identifier>();
        this.next();
        if (this.match(tt.parenL) || this.match(tt.lt)) {
          return this.tsParseSignatureMember(
            "TSConstructSignatureDeclaration",
            node,
          );
        } else {
          node.key = this.createIdentifier(id, "new");
          return this.tsParsePropertyOrMethodSignature(node, false);
        }
      }

      this.tsParseModifiers(IndexSignatureModifiers, undefined, node);

      const idx = this.tsTryParseIndexSignature(node);
      if (idx) {
        return idx;
      }

      super.parsePropertyName(node);
      if (
        !node.computed &&
        node.key.type === "Identifier" &&
        (node.key.name === "get" || node.key.name === "set") &&
        tsTokenCanFollowModifier(this.state.type)
      ) {
        node.kind = node.key.name;
        super.parsePropertyName(node);
        // Allow < here so that we can recover from get key<T> later
        if (!this.match(tt.parenL) && !this.match(tt.lt)) {
          this.unexpected(null, tt.parenL);
        }
      }
      return this.tsParsePropertyOrMethodSignature(node, !!node.readonly);
    }

    tsParseTypeLiteral(): N.TSTypeLiteral {
      const node = this.startNode<N.TSTypeLiteral>();
      node.members = this.tsParseObjectTypeMembers();
      return this.finishNode(node, "TSTypeLiteral");
    }

    tsParseObjectTypeMembers(): N.TSTypeElement[] {
      this.expect(tt.braceL);
      const members = this.tsParseList("TypeMembers", this.tsParseTypeMember);
      this.expect(tt.braceR);
      return members;
    }

    tsIsStartOfMappedType(): boolean {
      this.nextToken(); // Skip '{'
      if (this.match(tt.plusMin)) {
        this.nextToken();
        return this.isContextual(tt._readonly);
      }
      if (this.isContextual(tt._readonly)) {
        this.nextToken();
      }
      if (!this.match(tt.bracketL)) {
        return false;
      }
      this.nextToken();
      if (!this.tsIsIdentifier()) {
        return false;
      }
      this.nextToken();
      return this.match(tt._in);
    }

    tsParseMappedType(): N.TSMappedType {
      const node = this.startNode<N.TSMappedType>();

      this.expect(tt.braceL);

      if (this.match(tt.plusMin)) {
        node.readonly = this.state.value;
        this.next();
        this.expectContextual(tt._readonly);
      } else if (this.eatContextual(tt._readonly)) {
        node.readonly = true;
      }

      this.expect(tt.bracketL);

      node.key = this.tsParseTypeParameterName();
      node.constraint = this.tsExpectThenParseType(tt._in);

      node.nameType = this.eatContextual(tt._as) ? this.tsParseType() : null;

      this.expect(tt.bracketR);

      if (this.match(tt.plusMin)) {
        node.optional = this.state.value;
        this.next();
        this.expect(tt.question);
      } else if (this.eat(tt.question)) {
        node.optional = true;
      }

      node.typeAnnotation = this.tsTryParseType();
      this.semicolon();
      this.expect(tt.braceR);

      return this.finishNode(node, "TSMappedType");
    }

    tsParseTupleType(): N.TSTupleType {
      const node = this.startNode<N.TSTupleType>();
      node.elementTypes = this.tsParseBracketedList(
        "TupleElementTypes",
        this.tsParseTupleElementType,
        /* bracket */ true,
        /* skipFirstToken */ false,
      );

      // Validate the elementTypes to ensure that no mandatory elements
      // follow optional elements
      let seenOptionalElement = false;
      node.elementTypes.forEach(elementNode => {
        const { type } = elementNode;

        if (
          seenOptionalElement &&
          type !== "TSRestType" &&
          type !== "TSOptionalType" &&
          !(type === "TSNamedTupleMember" && elementNode.optional)
        ) {
          this.raise(TSErrors.OptionalTypeBeforeRequired, elementNode);
        }

        seenOptionalElement ||=
          (type === "TSNamedTupleMember" && elementNode.optional) ||
          type === "TSOptionalType";
      });

      return this.finishNode(node, "TSTupleType");
    }

    tsParseTupleElementType(): N.TSNamedTupleMember | N.TSType {
      // parses `...TsType[]`

      const restStartLoc = this.state.startLoc;

      const rest = this.eat(tt.ellipsis);
      const { startLoc } = this.state;

      let labeled: boolean;
      let label: N.Identifier;
      let optional: boolean;
      let type: N.TSNamedTupleMember | N.TSType;

      const isWord = tokenIsKeywordOrIdentifier(this.state.type);
      const chAfterWord = isWord ? this.lookaheadCharCode() : null;
      if (chAfterWord === charCodes.colon) {
        labeled = true;
        optional = false;
        label = this.parseIdentifier(true);
        this.expect(tt.colon);
        type = this.tsParseType();
      } else if (chAfterWord === charCodes.questionMark) {
        optional = true;
        const wordName = this.state.value;
        const typeOrLabel = this.tsParseNonArrayType();

        if (this.lookaheadCharCode() === charCodes.colon) {
          labeled = true;
          label = this.createIdentifier(
            this.startNodeAt<N.Identifier>(startLoc),
            wordName,
          );
          this.expect(tt.question);
          this.expect(tt.colon);
          type = this.tsParseType();
        } else {
          labeled = false;
          type = typeOrLabel;
          this.expect(tt.question);
        }
      } else {
        type = this.tsParseType();
        optional = this.eat(tt.question);
        // In this case (labeled === true) could be only in invalid label.
        // E.g. [x.y:type]
        // An error is raised while processing node.
        labeled = this.eat(tt.colon);
      }

      if (labeled) {
        let labeledNode: Undone<N.TSNamedTupleMember>;
        if (label!) {
          labeledNode = this.startNodeAt<N.TSNamedTupleMember>(startLoc);
          labeledNode.optional = optional;
          labeledNode.label = label;
          labeledNode.elementType = type;

          if (this.eat(tt.question)) {
            labeledNode.optional = true;
            this.raise(
              TSErrors.TupleOptionalAfterType,
              this.state.lastTokStartLoc!,
            );
          }
        } else {
          labeledNode = this.startNodeAt<N.TSNamedTupleMember>(startLoc);
          labeledNode.optional = optional;
          this.raise(TSErrors.InvalidTupleMemberLabel, type);
          // @ts-expect-error This produces an invalid AST, but at least we don't drop
          // nodes representing the invalid source.
          labeledNode.label = type;
          labeledNode.elementType = this.tsParseType();
        }
        type = this.finishNode(labeledNode, "TSNamedTupleMember");
      } else if (optional) {
        const optionalTypeNode = this.startNodeAt<N.TSOptionalType>(startLoc);
        optionalTypeNode.typeAnnotation = type;
        type = this.finishNode(optionalTypeNode, "TSOptionalType");
      }

      if (rest) {
        const restNode = this.startNodeAt<N.TSRestType>(restStartLoc);
        restNode.typeAnnotation = type;
        type = this.finishNode(restNode, "TSRestType");
      }

      return type;
    }

    tsParseParenthesizedType(): N.TSParenthesizedType {
      const node = this.startNode<N.TSParenthesizedType>();
      this.expect(tt.parenL);
      node.typeAnnotation = this.tsParseType();
      this.expect(tt.parenR);
      return this.finishNode(node, "TSParenthesizedType");
    }

    tsParseFunctionOrConstructorType(
      type: "TSFunctionType" | "TSConstructorType",
      abstract?: boolean,
    ): N.TSFunctionType | N.TSConstructorType {
      const node = this.startNode<N.TSFunctionType | N.TSConstructorType>();
      if (type === "TSConstructorType") {
        (node as Undone<N.TSConstructorType>).abstract = !!abstract;
        if (abstract) this.next();
        this.next(); // eat `new`
      }
      this.tsInConditionalTypesContext(() =>
        this.tsFillSignature(tt.arrow, node),
      );
      return this.finishNode(node, type);
    }

    tsParseLiteralTypeNode(): N.TSLiteralType {
      const node = this.startNode<N.TSLiteralType>();
      switch (this.state.type) {
        case tt.num:
        case tt.bigint:
        case tt.string:
        case tt._true:
        case tt._false:
          // For compatibility to estree we cannot call parseLiteral directly here
          // @ts-expect-error refine typings
          node.literal = super.parseExprAtom();
          break;
        default:
          this.unexpected();
      }
      return this.finishNode(node, "TSLiteralType");
    }

    tsParseTemplateLiteralType(): N.TSTemplateLiteralType | N.TSLiteralType {
      const startLoc = this.state.startLoc;
      let curElt = this.parseTemplateElement(false);
      const quasis = [curElt];
      if (curElt.tail) {
        const node = this.startNodeAt<N.TSLiteralType>(startLoc);
        const literal = this.startNodeAt<N.TemplateLiteral>(startLoc);
        literal.expressions = [];
        literal.quasis = quasis;
        node.literal = this.finishNode(literal, "TemplateLiteral");
        return this.finishNode(node, "TSLiteralType");
      } else {
        const substitutions: N.TSType[] = [];
        while (!curElt.tail) {
          substitutions.push(this.tsParseType());
          this.readTemplateContinuation();
          quasis.push((curElt = this.parseTemplateElement(false)));
        }
        const node = this.startNodeAt<N.TSTemplateLiteralType>(startLoc);
        node.types = substitutions;
        node.quasis = quasis;
        return this.finishNode(node, "TSTemplateLiteralType");
      }
    }

    parseTemplateSubstitution(): N.TSType | N.Expression {
      if (this.state.inType) return this.tsParseType();
      return super.parseTemplateSubstitution();
    }

    tsParseThisTypeOrThisTypePredicate(): N.TSThisType | N.TSTypePredicate {
      const thisKeyword = this.tsParseThisTypeNode();
      if (this.isContextual(tt._is) && !this.hasPrecedingLineBreak()) {
        return this.tsParseThisTypePredicate(thisKeyword);
      } else {
        return thisKeyword;
      }
    }

    tsParseNonArrayType(): N.TSType {
      switch (this.state.type) {
        case tt.string:
        case tt.num:
        case tt.bigint:
        case tt._true:
        case tt._false:
          return this.tsParseLiteralTypeNode();
        case tt.plusMin:
          if (this.state.value === "-") {
            const node = this.startNode<N.TSLiteralType>();
            const nextToken = this.lookahead();
            if (nextToken.type !== tt.num && nextToken.type !== tt.bigint) {
              this.unexpected();
            }

            const unary = this.startNode<N.UnaryExpression>();
            this.next();
            unary.operator = "-";
            unary.prefix = true;
            unary.argument =
              nextToken.type === tt.num
                ? this.parseNumericLiteral(this.state.value)
                : this.parseBigIntLiteral(this.state.value);
            node.literal = this.finishNode(unary, "UnaryExpression");
            return this.finishNode(node, "TSLiteralType");
          }
          break;
        case tt._this:
          return this.tsParseThisTypeOrThisTypePredicate();
        case tt._typeof:
          return this.tsParseTypeQuery();
        case tt._import:
          return this.tsParseImportType();
        case tt.braceL: {
          const next = this.nextTokenStart();
          const ch = this.input.charCodeAt(next);
          if (
            (ch === charCodes.leftSquareBracket ||
              ch === charCodes.plusSign ||
              ch === charCodes.dash ||
              (ch === charCodes.lowercaseR &&
                this.isUnparsedContextual(next, "readonly"))) &&
            this.tsTokenLookAhead(this.tsIsStartOfMappedType)
          ) {
            return this.tsParseMappedType();
          }
          return this.tsParseTypeLiteral();
        }
        case tt.bracketL:
          return this.tsParseTupleType();
        case tt.parenL:
          if (
            !(this.optionFlags & OptionFlags.CreateParenthesizedExpressions)
          ) {
            const startLoc = this.state.startLoc;
            this.next();
            const type = this.tsParseType();
            this.expect(tt.parenR);
            this.addExtra(type, "parenthesized", true);
            this.addExtra(type, "parenStart", startLoc.index);
            return type;
          }

          return this.tsParseParenthesizedType();
        case tt.templateNonTail:
        case tt.templateTail:
          return this.tsParseTemplateLiteralType();
        default: {
          const { type } = this.state;
          if (
            tokenIsIdentifier(type) ||
            type === tt._void ||
            type === tt._null
          ) {
            const nodeType =
              type === tt._void
                ? "TSVoidKeyword"
                : type === tt._null
                  ? "TSNullKeyword"
                  : keywordTypeFromName(this.state.value);
            if (
              nodeType !== undefined &&
              this.lookaheadCharCode() !== charCodes.dot
            ) {
              const node = this.startNode<N.TSKeywordType>();
              this.next();
              return this.finishNode(node, nodeType);
            }
            return this.tsParseTypeReference();
          }
        }
      }

      throw this.unexpected();
    }

    tsParseArrayTypeOrHigher(): N.TSType {
      const { startLoc } = this.state;
      let type = this.tsParseNonArrayType();
      while (!this.hasPrecedingLineBreak() && this.eat(tt.bracketL)) {
        if (this.match(tt.bracketR)) {
          const node = this.startNodeAt<N.TSArrayType>(startLoc);
          node.elementType = type;
          this.expect(tt.bracketR);
          type = this.finishNode(node, "TSArrayType");
        } else {
          const node = this.startNodeAt<N.TSIndexedAccessType>(startLoc);
          node.objectType = type;
          node.indexType = this.tsParseType();
          this.expect(tt.bracketR);
          type = this.finishNode(node, "TSIndexedAccessType");
        }
      }
      return type;
    }

    tsParseTypeOperator(): N.TSTypeOperator {
      const node = this.startNode<N.TSTypeOperator>();
      const operator = this.state.value;
      this.next(); // eat operator
      node.operator = operator;
      node.typeAnnotation = this.tsParseTypeOperatorOrHigher();

      if (operator === "readonly") {
        this.tsCheckTypeAnnotationForReadOnly(node);
      }

      return this.finishNode(node, "TSTypeOperator");
    }

    tsCheckTypeAnnotationForReadOnly(node: Undone<N.TSTypeOperator>) {
      switch (node.typeAnnotation.type) {
        case "TSTupleType":
        case "TSArrayType":
          return;
        default:
          this.raise(TSErrors.UnexpectedReadonly, node);
      }
    }

    tsParseInferType(): N.TSInferType {
      const node = this.startNode<N.TSInferType>();
      this.expectContextual(tt._infer);
      if (!this.state.inConditionalExtendsType) {
        this.raise(TSErrors.InferNotAllowed, node);
      }
      const typeParameter = this.startNode<N.TSTypeParameter>();
      typeParameter.name = this.tsParseTypeParameterName();
      typeParameter.constraint = this.match(tt._extends)
        ? this.tsTryParse(this.tsParseConstraintForInferType)
        : undefined;
      node.typeParameter = this.finishNode(typeParameter, "TSTypeParameter");
      return this.finishNode(node, "TSInferType");
    }

    tsParseConstraintForInferType() {
      this.next(); // extends
      const constraint = this.tsInConditionalTypesContext(
        this.tsParseType,
        /* disallow */ true,
      );
      if (
        this.state.inDisallowConditionalTypesContext ||
        !this.match(tt.question)
      ) {
        return constraint;
      }
    }

    tsParseTypeOperatorOrHigher(): N.TSType {
      const { type } = this.state;
      const isInfer = type === tt._infer;
      if (
        (isInfer || tokenIsTSTypeOperator(type)) &&
        !this.state.containsEsc &&
        // `keyof.T` references the type `T` of the namespace `keyof`
        !(
          this.lookaheadCharCode() === charCodes.dot &&
          this.lookahead().type === tt.dot
        )
      ) {
        return isInfer ? this.tsParseInferType() : this.tsParseTypeOperator();
      }
      return this.tsInConditionalTypesContext(this.tsParseArrayTypeOrHigher);
    }

    tsParseUnionOrIntersectionType(
      kind: "TSUnionType" | "TSIntersectionType",
      parseConstituentType: (this: this) => N.TSType,
      operator: TokenType,
    ): N.TSType {
      const startLoc = this.state.startLoc;
      const hasLeadingOperator = this.eat(operator);
      const first = parseConstituentType.call(this);
      if (!hasLeadingOperator && !this.match(operator)) {
        return first;
      }
      const node = this.startNodeAt<N.TSUnionType | N.TSIntersectionType>(
        startLoc,
      );
      const types = [first];
      while (this.eat(operator)) types.push(parseConstituentType.call(this));
      node.types = types;
      return this.finishNode(node, kind);
    }

    tsParseIntersectionTypeOrHigher(): N.TSType {
      return this.tsParseUnionOrIntersectionType(
        "TSIntersectionType",
        this.tsParseTypeOperatorOrHigher,
        tt.bitwiseAND,
      );
    }

    tsParseUnionTypeOrHigher() {
      return this.tsParseUnionOrIntersectionType(
        "TSUnionType",
        this.tsParseIntersectionTypeOrHigher,
        tt.bitwiseOR,
      );
    }

    tsIsStartOfFunctionType() {
      if (this.match(tt.lt)) {
        return true;
      }
      if (!this.match(tt.parenL)) return false;
      const ch = this.lookaheadCharCode();
      if (ch === charCodes.rightParenthesis) return true;
      // Keep non-ASCII code units on the token path, including surrogate pairs.
      if (
        ch < 0x80 &&
        !isIdentifierStart(ch) &&
        ch !== charCodes.backslash &&
        ch !== charCodes.dot &&
        ch !== charCodes.leftCurlyBrace &&
        ch !== charCodes.leftSquareBracket &&
        ch !== charCodes.percentSign // %%placeholder%%
      ) {
        return false;
      }
      return this.tsLookAhead(this.tsIsUnambiguouslyStartOfFunctionType);
    }

    tsSkipParameterStart(): boolean {
      if (tokenIsIdentifier(this.state.type) || this.match(tt._this)) {
        this.next();
        return true;
      }

      const isObjectPattern = this.match(tt.braceL);
      if (isObjectPattern || this.match(tt.bracketL)) {
        if (!isObjectPattern) this.next();
        // Return true if we can parse an object or array pattern without errors
        const { errors } = this.state;
        const previousErrorCount = errors.length;
        const scopeStacksSnapshot = this.snapshotScopeStacks();
        try {
          if (isObjectPattern) {
            this.parseObjectLike(tt.braceR, true);
          } else {
            super.parseBindingList(
              tt.bracketR,
              charCodes.rightSquareBracket,
              ParseBindingListFlags.ALLOW_EMPTY,
            );
          }
          return errors.length === previousErrorCount;
        } catch {
          this.restoreScopeStacks(scopeStacksSnapshot);
          return false;
        }
      }

      return false;
    }

    tsIsUnambiguouslyStartOfFunctionType(): boolean {
      this.next();
      if (this.match(tt.parenR) || this.match(tt.ellipsis)) {
        // ( )
        // ( ...
        return true;
      }
      if (this.tsSkipParameterStart()) {
        if (
          this.match(tt.colon) ||
          this.match(tt.comma) ||
          this.match(tt.question) ||
          this.match(tt.eq)
        ) {
          // ( xxx :
          // ( xxx ,
          // ( xxx ?
          // ( xxx =
          return true;
        }
        if (this.match(tt.parenR)) {
          this.next();
          if (this.match(tt.arrow)) {
            // ( xxx ) =>
            return true;
          }
        }
      }
      return false;
    }

    tsParseTypeOrTypePredicateAnnotation(
      returnToken: TokenType,
    ): N.TSTypeAnnotation {
      return this.tsInType(() => {
        const t = this.startNode<N.TSTypeAnnotation>();
        this.expect(returnToken);

        const startLoc = this.state.startLoc;
        const asserts =
          this.match(tt._asserts) &&
          !!this.tsTryParse(this.tsParseTypePredicateAsserts);

        if (asserts && this.match(tt._this)) {
          const node = this.startNodeAt<N.TSTypePredicate>(startLoc);
          // When asserts is false, thisKeyword is handled by tsParseNonArrayType
          // : asserts this is type
          let thisTypePredicate = this.tsParseThisTypeOrThisTypePredicate();
          // if it turns out to be a `TSThisType`, wrap it with `TSTypePredicate`
          // : asserts this
          if (thisTypePredicate.type === "TSThisType") {
            node.parameterName = thisTypePredicate;
            node.asserts = true;
            (node as N.TSTypePredicate).typeAnnotation = null;
            thisTypePredicate = this.finishNode(node, "TSTypePredicate");
          } else {
            this.resetStartLocationFromNode(thisTypePredicate, node);
            thisTypePredicate.asserts = true;
          }
          t.typeAnnotation = thisTypePredicate;
          return this.finishNode(t, "TSTypeAnnotation");
        }

        let typePredicateVariable: N.Identifier | undefined;
        if (this.match(tt.placeholder)) {
          // A %%name%% placeholder spans multiple tokens.
          typePredicateVariable = this.tsTryParse(
            this.tsParseTypePredicatePrefix,
          );
        } else if (
          this.tsIsIdentifier() &&
          this.isUnparsedContextual(this.nextTokenInLineStart(), "is")
        ) {
          typePredicateVariable = this.tsParseTypePredicatePrefix();
        }

        if (!typePredicateVariable) {
          if (!asserts) {
            // : type
            return this.tsParseTypeAnnotation(/* eatColon */ false, t);
          }

          // : asserts foo
          const node = this.startNodeAt<N.TSTypePredicate>(startLoc);
          node.parameterName = this.parseIdentifier();
          node.asserts = asserts;
          (node as N.TSTypePredicate).typeAnnotation = null;
          t.typeAnnotation = this.finishNode(node, "TSTypePredicate");
          return this.finishNode(t, "TSTypeAnnotation");
        }

        // : asserts foo is type
        const node = this.startNodeAt<N.TSTypePredicate>(startLoc);
        const type = this.tsParseTypeAnnotation(/* eatColon */ false);
        node.parameterName = typePredicateVariable;
        node.typeAnnotation = type;
        node.asserts = asserts;
        t.typeAnnotation = this.finishNode(node, "TSTypePredicate");
        return this.finishNode(t, "TSTypeAnnotation");
      });
    }

    tsTryParseTypeOrTypePredicateAnnotation(): N.TSTypeAnnotation | undefined {
      if (this.match(tt.colon)) {
        return this.tsParseTypeOrTypePredicateAnnotation(tt.colon);
      }
    }

    tsTryParseTypeAnnotation(): N.TSTypeAnnotation | undefined {
      if (this.match(tt.colon)) {
        return this.tsParseTypeAnnotation();
      }
    }

    tsTryParseType(): N.TSType | undefined {
      return this.tsEatThenParseType(tt.colon);
    }

    tsParseTypePredicatePrefix(): N.Identifier | undefined {
      const id = this.parseIdentifier();
      if (this.isContextual(tt._is) && !this.hasPrecedingLineBreak()) {
        this.next();
        return id;
      }
    }

    tsParseTypePredicateAsserts(): boolean {
      if (this.state.type !== tt._asserts) {
        return false;
      }
      const containsEsc = this.state.containsEsc;
      this.next();
      if (!tokenIsIdentifier(this.state.type) && !this.match(tt._this)) {
        return false;
      }

      if (containsEsc) {
        this.raise(
          Errors.InvalidEscapedReservedWord,
          this.state.lastTokStartLoc!,
          {
            reservedWord: "asserts",
          },
        );
      }

      return true;
    }

    tsParseTypeAnnotation(
      eatColon = true,
      t: Undone<N.TSTypeAnnotation> = this.startNode<N.TSTypeAnnotation>(),
    ): N.TSTypeAnnotation {
      this.tsInType(() => {
        if (eatColon) this.expect(tt.colon);
        t.typeAnnotation = this.tsParseType();
      });
      return this.finishNode(t, "TSTypeAnnotation");
    }

    /** Be sure to be in a type context before calling this, using `tsInType`. */
    tsParseType(): N.TSType {
      // Need to set `state.inType` so that we don't parse JSX in a type context.
      assert(this.state.inType);
      const type = this.tsParseNonConditionalType();

      if (
        this.state.inDisallowConditionalTypesContext ||
        this.hasPrecedingLineBreak() ||
        !this.eat(tt._extends)
      ) {
        return type;
      }
      const node = this.startNodeAtNode<N.TSConditionalType>(type);
      node.checkType = type;

      node.extendsType = this.tsInConditionalExtendsType(
        this.tsParseNonConditionalType,
      );

      // The guard above ensures conditional types are allowed in both branches.
      this.expect(tt.question);
      node.trueType = this.tsParseType();

      this.expect(tt.colon);
      node.falseType = this.tsParseType();

      return this.finishNode(node, "TSConditionalType");
    }

    isAbstractConstructorSignature(): boolean {
      return (
        this.isContextual(tt._abstract) && this.isLookaheadContextual("new")
      );
    }

    tsParseNonConditionalType(): N.TSType {
      if (this.tsIsStartOfFunctionType()) {
        return this.tsParseFunctionOrConstructorType("TSFunctionType");
      }
      if (this.match(tt._new)) {
        // As in `new () => Date`
        return this.tsParseFunctionOrConstructorType("TSConstructorType");
      } else if (this.isAbstractConstructorSignature()) {
        // As in `abstract new () => Date`
        return this.tsParseFunctionOrConstructorType(
          "TSConstructorType",
          /* abstract */ true,
        );
      }
      return this.tsParseUnionTypeOrHigher();
    }

    tsParseTypeAssertion(): N.TSTypeAssertion {
      if (this.getPluginOption("typescript", "disallowAmbiguousJSXLike")) {
        this.raise(TSErrors.ReservedTypeAssertion, this.state.startLoc);
      }

      const node = this.startNode<N.TSTypeAssertion>();
      node.typeAnnotation = this.tsInType(() => {
        this.next(); // "<"
        return this.match(tt._const)
          ? this.tsParseTypeReference()
          : this.tsParseType();
      });
      this.expect(tt.gt);
      this.state.canStartArrow = false;
      node.expression = this.parseMaybeUnary();
      return this.finishNode(node, "TSTypeAssertion");
    }

    tsParseHeritageClause(token: "extends"): N.TSInterfaceHeritage[];
    tsParseHeritageClause(token: "implements"): N.TSClassImplements[];
    tsParseHeritageClause(
      token: "extends" | "implements",
    ): N.TSClassImplements[] | N.TSInterfaceHeritage[] {
      const originalStartLoc = this.state.startLoc;

      const delimitedList = this.tsParseDelimitedList(
        "HeritageClauseElement",
        () => {
          const expression =
            ((this.state.canStartArrow = false), super.parseExprSubscripts());
          if (!tsIsEntityName(expression)) {
            this.raise(TSErrors.InvalidHeritageClauseType, expression.start!, {
              token,
            });
          }
          const nodeType =
            token === "extends" ? "TSInterfaceHeritage" : "TSClassImplements";
          if (expression.type === "TSInstantiationExpression") {
            // @ts-expect-error cast TSInstantiationExpression to TSInterfaceHeritage/TSClassImplements
            expression.type = nodeType;
            return expression;
          }
          const node = this.startNodeAtNode<
            N.TSInterfaceHeritage | N.TSClassImplements
          >(expression);
          node.expression = expression;
          // The last element can not form a TSInstantiationExpression because of the bail condition in
          // `parseSubscript`, in this case we have to parse type arguments again
          if (this.match(tt.lt) || this.match(tt.bitShiftL)) {
            node.typeArguments = this.tsParseTypeArgumentsInExpression();
          }
          return this.finishNode(node, nodeType);
        },
      );

      if (!delimitedList.length) {
        this.raise(TSErrors.EmptyHeritageClauseType, originalStartLoc, {
          token,
        });
      }

      return delimitedList as N.TSClassImplements[] | N.TSInterfaceHeritage[];
    }

    tsParseInterfaceDeclaration(
      node: Undone<N.TSInterfaceDeclaration>,
      properties: {
        declare?: true;
      } = {},
    ): N.TSInterfaceDeclaration | null {
      if (this.hasFollowingLineBreak()) return null;
      this.expectContextual(tt._interface);
      if (properties.declare) node.declare = true;
      if (tokenIsIdentifier(this.state.type)) {
        node.id = this.parseIdentifier();
        this.declareNameFromIdentifier(node.id, BindingFlag.TYPE_TS_INTERFACE);
      } else {
        // @ts-expect-error set id to null in order to produce a recoverable error
        node.id = null;
        this.raise(TSErrors.MissingInterfaceName, this.state.startLoc);
      }

      node.typeParameters = this.tsTryParseTypeParameters(
        parseInOutConstTypeParameter,
      );
      if (this.eat(tt._extends)) {
        node.extends = this.tsParseHeritageClause("extends");
      }
      const body = this.startNode<N.TSInterfaceBody>();
      body.body = this.tsInType(this.tsParseObjectTypeMembers);
      node.body = this.finishNode(body, "TSInterfaceBody");
      return this.finishNode(node, "TSInterfaceDeclaration");
    }

    tsParseTypeAliasDeclaration(
      node: Undone<N.TSTypeAliasDeclaration>,
    ): N.TSTypeAliasDeclaration {
      node.id = this.parseIdentifier();
      this.declareNameFromIdentifier(node.id, BindingFlag.TYPE_TS_TYPE);

      node.typeAnnotation = this.tsInType(() => {
        node.typeParameters = this.tsTryParseTypeParameters(
          parseInOutTypeParameter,
        );

        this.expect(tt.eq);

        if (
          this.isContextual(tt._intrinsic) &&
          this.lookaheadCharCode() !== charCodes.dot
        ) {
          const node = this.startNode<N.TSKeywordType>();
          this.next();
          return this.finishNode(node, "TSIntrinsicKeyword");
        }

        return this.tsParseType();
      });

      this.semicolon();
      return this.finishNode(node, "TSTypeAliasDeclaration");
    }

    // Parse in top level normal context if we are in a JSX context
    tsInTopLevelContext<T>(cb: () => T): T {
      if (this.curContext() !== tc.brace) {
        const oldContext = this.state.context;
        this.state.context = [oldContext[0]];
        try {
          return cb();
        } finally {
          this.state.context = oldContext;
        }
      } else {
        return cb();
      }
    }

    /**
     * Runs `cb` in a type context.
     * This should be called one token *before* the first type token,
     * so that the call to `next()` is run in type context.
     */
    tsInType<T>(cb: (this: this) => T): T {
      const oldInType = this.state.inType;
      this.state.inType = true;
      try {
        return cb.call(this);
      } finally {
        this.state.inType = oldInType;
      }
    }

    tsInConditionalTypesContext<T>(cb: (this: this) => T, disallow = false): T {
      const wasDisallowed = this.state.inDisallowConditionalTypesContext;
      this.state.inDisallowConditionalTypesContext = disallow;
      try {
        return cb.call(this);
      } finally {
        this.state.inDisallowConditionalTypesContext = wasDisallowed;
      }
    }

    tsInConditionalExtendsType<T>(cb: (this: this) => T): T {
      const wasDisallowed = this.state.inDisallowConditionalTypesContext;
      const wasInConditionalExtends = this.state.inConditionalExtendsType;
      this.state.inDisallowConditionalTypesContext = true;
      this.state.inConditionalExtendsType = true;
      try {
        return cb.call(this);
      } finally {
        this.state.inDisallowConditionalTypesContext = wasDisallowed;
        this.state.inConditionalExtendsType = wasInConditionalExtends;
      }
    }

    tsEatThenParseType(token: TokenType): N.TSType | undefined {
      if (this.match(token)) {
        return this.tsNextThenParseType();
      }
    }

    tsExpectThenParseType(token: TokenType): N.TSType {
      return this.tsInType(() => {
        this.expect(token);
        return this.tsParseType();
      });
    }

    tsNextThenParseType(): N.TSType {
      return this.tsInType(() => {
        this.next();
        return this.tsParseType();
      });
    }

    tsParseEnumMember(): N.TSEnumMember {
      const node = this.startNode<N.TSEnumMember>();
      // Computed property names are grammar errors in an enum, so accept just string literal or identifier.
      node.id = this.match(tt.string)
        ? super.parseStringLiteral(this.state.value)
        : this.parseIdentifier(/* liberal */ true);
      if (this.eat(tt.eq)) {
        node.initializer = super.parseMaybeAssignAllowIn();
      }
      return this.finishNode(node, "TSEnumMember");
    }

    tsParseEnumDeclaration(
      node: Undone<N.TSEnumDeclaration>,
      properties: {
        const?: true;
        declare?: true;
      } = {},
    ): N.TSEnumDeclaration {
      if (properties.const) node.const = true;
      if (properties.declare) node.declare = true;
      this.expectContextual(tt._enum);
      node.id = this.parseIdentifier();
      this.checkIdentifier(
        node.id,
        node.const ? BindingFlag.TYPE_TS_CONST_ENUM : BindingFlag.TYPE_TS_ENUM,
      );

      node.body = this.tsParseEnumBody();

      return this.finishNode(node, "TSEnumDeclaration");
    }

    tsParseEnumBody(): N.TSEnumBody {
      const node = this.startNode<N.TSEnumBody>();
      this.expect(tt.braceL);
      node.members = this.tsParseDelimitedList(
        "EnumMembers",
        this.tsParseEnumMember,
      );
      this.expect(tt.braceR);
      return this.finishNode(node, "TSEnumBody");
    }

    tsParseModuleBlock(flags: ScopeFlag): N.TSModuleBlock {
      const node = this.startNode<N.TSModuleBlock>();
      this.scope.enter(flags);

      this.expect(tt.braceL);
      // Inside of a module block is considered "top-level", meaning it can have imports and exports.
      super.parseBlockOrModuleBlockBody(
        (node.body = []),
        /* directives */ undefined,
        /* topLevel */ true,
        /* end */ tt.braceR,
      );
      this.next(); // eat `}`

      const { scopeStack } = this.scope;
      const blockScope = scopeStack[scopeStack.length - 1];
      this.scope.exit();
      if (blockScope.deferredExports) {
        // An export can refer to a name declared later in the same block or
        // an enclosing one.
        for (const id of blockScope.deferredExports) {
          if (
            !blockScope.tsNames.has(id.name) &&
            !blockScope.names.has(id.name)
          ) {
            this.scope.checkLocalExport(id);
          }
        }
      }
      return this.finishNode(node, "TSModuleBlock");
    }

    tsParseNamespaceDeclaration(
      node: Undone<N.TSModuleDeclaration>,
    ): N.TSModuleDeclaration {
      node.id = this.tsParseEntityName(tsParseEntityNameFlags.NONE);

      if (node.id.type === "Identifier") {
        this.checkIdentifier(node.id, BindingFlag.TYPE_TS_NAMESPACE);
      }

      this.prodParam.enter(ParamKind.PARAM);
      node.body = this.tsParseModuleBlock(ScopeFlag.TS_NAMESPACE);
      this.prodParam.exit();

      return this.finishNode(node, "TSModuleDeclaration");
    }

    tsParseModuleAttributes(): N.ImportAttribute[] {
      this.expect(tt.braceL);
      const attrs = [];
      const attrNames = new Set<string>();
      while (!this.eat(tt.braceR)) {
        attrs.push(this.parseImportAttribute(attrNames));
        this.tsParseTypeMemberSemicolon();
      }
      return attrs;
    }

    tsParseAmbientExternalModuleDeclaration(
      node: Undone<N.TSModuleDeclaration>,
    ): N.TSModuleDeclaration {
      const isGlobal = this.isContextual(tt._global);
      if (isGlobal) {
        node.kind = "global";
        node.id = this.parseIdentifier();
      } else {
        node.kind = "module";
        const { type, value } = this.state;
        if (type === tt.string) {
          node.id = super.parseStringLiteral(value);
          if (
            this.match(tt._with) &&
            this.lookaheadCharCode() === charCodes.leftCurlyBrace
          ) {
            this.next();
            node.attributes = this.tsParseModuleAttributes();
          }
        } else if (tokenIsIdentifier(type)) {
          this.raise(
            TSErrors.InlineModuleDeclarationMustUseString,
            this.state.startLoc,
          );
          node.id = this.tsParseEntityName(tsParseEntityNameFlags.NONE);
        } else if (type === tt.braceL) {
          this.raise(TSErrors.EmptyNamespaceName, this.state.startLoc);
        } else {
          this.raise(TSErrors.InvalidNamespaceName, this.state.startLoc, value);
          // @ts-expect-error Parse as an expression atom to recover from the error
          node.id = super.parseExprAtom();
        }
      }
      if (this.match(tt.braceL)) {
        this.prodParam.enter(ParamKind.PARAM);
        node.body = this.tsParseModuleBlock(
          isGlobal ? ScopeFlag.TS_GLOBAL : ScopeFlag.TS_MODULE,
        );
        this.prodParam.exit();
      } else {
        this.semicolon();
      }

      return this.finishNode(node, "TSModuleDeclaration");
    }

    tsParseImportEqualsDeclaration(
      node: Undone<N.TSImportEqualsDeclaration>,
      maybeDefaultIdentifier?: N.Identifier | null,
      bindingType = BindingFlag.TYPE_TS_VALUE_IMPORT,
    ): N.TSImportEqualsDeclaration {
      node.id = maybeDefaultIdentifier || this.parseIdentifier();
      this.checkIdentifier(node.id, bindingType);
      this.expect(tt.eq);
      const moduleReference = this.tsParseModuleReference();
      if (
        node.importKind === "type" &&
        moduleReference.type !== "TSExternalModuleReference"
      ) {
        this.raise(TSErrors.ImportAliasHasImportType, moduleReference);
      }
      node.moduleReference = moduleReference;
      this.semicolon();
      return this.finishNode(node, "TSImportEqualsDeclaration");
    }

    tsIsExternalModuleReference(): boolean {
      return (
        this.isContextual(tt._require) &&
        this.lookaheadCharCode() === charCodes.leftParenthesis
      );
    }

    tsParseModuleReference() {
      return this.tsIsExternalModuleReference()
        ? this.tsParseExternalModuleReference()
        : this.tsParseEntityName(tsParseEntityNameFlags.NONE);
    }

    tsParseExternalModuleReference(): N.TSExternalModuleReference {
      const node = this.startNode<N.TSExternalModuleReference>();
      this.expectContextual(tt._require);
      this.expect(tt.parenL);
      if (!this.match(tt.string)) {
        this.unexpected();
      }
      // For compatibility to estree we cannot call parseLiteral directly here
      node.expression = super.parseExprAtom() as N.StringLiteral;
      this.expect(tt.parenR);
      this.sawUnambiguousESM = true;
      return this.finishNode(node, "TSExternalModuleReference");
    }

    // Utilities

    // Use `nextToken()` in the callback because `next()` has side effects.
    tsTokenLookAhead<T>(f: (this: this) => T): T {
      const state = this.state;
      const wasLookahead = this.isLookahead;
      this.state = this.createLookaheadState(state);
      this.isLookahead = true;
      try {
        return f.call(this);
      } finally {
        this.isLookahead = wasLookahead;
        this.state = state;
      }
    }

    tsLookAhead<T>(f: (this: this) => T): T {
      const state = this.state.clone();
      const res = f.call(this);
      this.state = state;
      return res;
    }

    tsTryParseAndCatch<T extends Undone<N.Node> | undefined | null>(
      f: () => T,
    ): T | undefined | null {
      const result = this.tryParse(
        abort =>
          // @ts-expect-error todo(flow->ts)
          f() || abort(),
      );

      if (result.aborted || !result.node) return;
      if (result.error) this.state = result.failState;
      // @ts-expect-error refine typings
      return result.node;
    }

    tsTryParse<T>(f: (this: this) => T | undefined | false): T | undefined {
      const state = this.state.clone();
      const result = f.call(this);
      if (result !== undefined && result !== false) {
        return result;
      }
      this.state = state;
    }

    tsTryParseDeclare(node: any) {
      if (this.isLineTerminator()) {
        return;
      }
      const startType = this.state.type;
      return this.tsInAmbientContext(() => {
        switch (startType) {
          case tt._function:
            node.declare = true;
            return super.parseFunctionStatement(
              node,
              /* async */ false,
              ParseStatementFlag.AllowDeclaration,
            );
          case tt._class:
            // While this is also set by tsTryParseDeclare, we need to set it
            // before parsing the class declaration to know how to register it in the scope.
            node.declare = true;
            return this.parseClass(
              node as Undone<N.ClassDeclaration>,
              /* isStatement */ true,
              /* optionalId */ false,
            );
          case tt._enum:
            return this.tsParseEnumDeclaration(node, { declare: true });
          case tt._global:
            return this.tsParseAmbientExternalModuleDeclaration(node);
          case tt._let:
            if (this.state.containsEsc) {
              return;
            }
          // fallthrough
          case tt._const:
          case tt._var:
            if (!this.match(tt._const) || !this.isLookaheadContextual("enum")) {
              node.declare = true;
              return this.parseVarStatement(node, this.state.value, true);
            }

            // `const enum = 0;` not allowed because "enum" is a strict mode reserved word.
            this.expect(tt._const);
            return this.tsParseEnumDeclaration(node, {
              const: true,
              declare: true,
            });
          case tt._using:
            if (this.isUsing()) {
              this.raise(
                TSErrors.InvalidModifierOnUsingDeclaration,
                this.state.startLoc,
                "declare",
              );
              node.declare = true;
              return this.parseVarStatement(node, "using", true);
            }
            break;
          case tt._await:
            if (this.isAwaitUsing()) {
              this.raise(
                TSErrors.InvalidModifierOnAwaitUsingDeclaration,
                this.state.startLoc,
                "declare",
              );
              node.declare = true;
              this.next(); // eat 'await'
              return this.parseVarStatement(node, "await using", true);
            }
            break;
          case tt._interface: {
            const result = this.tsParseInterfaceDeclaration(node, {
              declare: true,
            });
            if (result) return result;
          }
          // fallthrough
          default:
            if (tokenIsIdentifier(startType)) {
              return this.tsParseDeclaration(
                node,
                this.state.type,
                /* next */ true,
                /* decorators */ null,
              );
            }
        }
      });
    }

    // Note: this won't be called unless the keyword is allowed in `shouldParseExportDeclaration`.
    tsTryParseExportDeclaration() {
      return this.tsParseDeclaration(
        this.startNode(),
        this.state.type,
        /* next */ true,
        /* decorators */ null,
      );
    }

    // Common to tsTryParseDeclare and tsTryParseExportDeclaration.
    tsParseDeclaration(
      node: any,
      type: number,
      next: boolean,
      decorators: N.Decorator[] | null,
    ):
      | N.ClassDeclaration
      | N.TSInterfaceDeclaration
      | N.TSTypeAliasDeclaration
      | N.TSModuleDeclaration
      | null
      | undefined {
      // no declaration apart from enum can be followed by a line break.
      switch (type) {
        case tt._abstract:
          if (
            this.tsCheckLineTerminator(next) &&
            (this.match(tt._class) || tokenIsIdentifier(this.state.type))
          ) {
            return this.tsParseAbstractDeclaration(node, decorators);
          }
          break;

        case tt._module:
          if (this.tsCheckLineTerminator(next)) {
            return this.tsParseAmbientExternalModuleDeclaration(node);
          }
          break;

        case tt._namespace:
          if (
            this.tsCheckLineTerminator(next) &&
            tokenIsIdentifier(this.state.type)
          ) {
            node.kind = "namespace";
            return this.tsParseNamespaceDeclaration(node);
          }
          break;

        case tt._type:
          if (
            this.tsCheckLineTerminator(next) &&
            tokenIsIdentifier(this.state.type)
          ) {
            return this.tsParseTypeAliasDeclaration(node);
          }
          break;
      }
    }

    tsCheckLineTerminator(next: boolean) {
      if (next) {
        if (this.hasFollowingLineBreak()) return false;
        this.next();
        return true;
      }
      return !this.isLineTerminator();
    }

    tsTryParseGenericAsyncArrowFunction(
      startLoc: Position,
    ): N.ArrowFunctionExpression | undefined {
      if (!this.match(tt.lt)) return;

      const res: Undone<N.ArrowFunctionExpression> | undefined | null =
        this.tsTryParseAndCatch(() => {
          const node = this.startNodeAt<N.ArrowFunctionExpression>(startLoc);
          node.typeParameters = this.tsParseTypeParameters(
            parseConstTypeParameter,
          );
          // Don't use overloaded parseFunctionParams which would look for "<" again.
          super.parseFunctionParams(node);
          node.returnType = this.tsTryParseTypeOrTypePredicateAnnotation();
          const arrowStartPos = this.offsetToSourcePos(startLoc.index);
          if (
            node.returnType &&
            this.match(tt.arrow) &&
            this.tsIsArrowReturnTypeRestrictedAt(arrowStartPos)
          ) {
            this.tsArrowReturnTypeAt.set(arrowStartPos, node.returnType.start!);
          }
          this.expect(tt.arrow);
          return node;
        });

      if (!res) return;

      const startPos = this.offsetToSourcePos(startLoc.index);
      const parse = () =>
        res.returnType && this.tsIsArrowReturnTypeRestrictedAt(startPos)
          ? this.tsParseWithDeferredArrowErrors(() =>
              super.parseArrowExpression(res, null, true),
            )
          : super.parseArrowExpression(res, null, true);
      return this.tsIsArrowReturnTypeRestrictedAt(startPos)
        ? this.tsParseWithRestrictedArrowReturnType(
            parse,
            // Without JSX, this might also be a call with type arguments.
            this.hasPlugin("jsx") || this.state.tsArrowReturnTypeAllowed,
          )
        : parse();
    }

    // Used when parsing type arguments from ES or JSX productions, where the first token
    // has been created without state.inType. Thus we need to re-scan the lt token.
    tsParseTypeArgumentsInExpression():
      N.TSTypeParameterInstantiation | undefined {
      if (this.reScan_lt() !== tt.lt) return;
      return this.tsParseTypeArguments();
    }

    tsParseTypeArguments(): N.TSTypeParameterInstantiation {
      const node = this.startNode<N.TSTypeParameterInstantiation>();
      node.params = this.tsInType(() =>
        this.tsInTopLevelContext(() => {
          this.expect(tt.lt);
          return this.tsParseDelimitedList(
            "TypeParametersOrArguments",
            this.tsParseType,
          );
        }),
      );
      if (node.params.length === 0) {
        this.raise(TSErrors.EmptyTypeArguments, node);
      } else if (!this.state.inType && this.curContext() === tc.brace) {
        // rescan `>` when we are no longer in type context and JSX parsing context
        // since it was tokenized when `inType` is `true`.
        this.reScan_lt_gt();
      }
      this.expect(tt.gt);
      return this.finishNode(node, "TSTypeParameterInstantiation");
    }

    tsIsDeclarationStart(): boolean {
      return tokenIsTSDeclarationStart(this.state.type);
    }

    // ======================================================
    // OVERRIDES
    // ======================================================

    isExportDefaultSpecifier(): boolean {
      if (this.tsIsDeclarationStart()) return false;
      return super.isExportDefaultSpecifier();
    }

    parseBindingElement(
      flags: ParseBindingListFlags,
      decorators: N.Decorator[],
    ): N.Identifier | N.Pattern | N.TSParameterProperty {
      // Store original location to include decorators/modifiers in range
      const startLoc = decorators.length ? null : this.state.startLoc;

      const modified: ModifierBase = {};
      this.tsParseModifiers(BindingElementModifiers, undefined, modified);
      const accessibility = modified.accessibility;
      const override = modified.override;
      const readonly = modified.readonly;
      if (
        !(flags & ParseBindingListFlags.IS_CONSTRUCTOR_PARAMS) &&
        (accessibility || readonly || override)
      ) {
        this.raise(
          TSErrors.UnexpectedParameterModifier,
          startLoc || decorators[0],
        );
      }

      const startLoc2 = this.state.startLoc;
      const left = this.parseMaybeDefault(startLoc2);
      if (flags & ParseBindingListFlags.IS_FUNCTION_PARAMS) {
        this.parseFunctionParamType(left);
      }
      const elt = this.parseMaybeDefault(startLoc2, left);
      if (accessibility || readonly || override) {
        const pp = startLoc
          ? this.startNodeAt<N.TSParameterProperty>(startLoc)
          : this.startNodeAtNode<N.TSParameterProperty>(decorators[0]);
        if (decorators.length) {
          pp.decorators = decorators;
        }
        if (accessibility) pp.accessibility = accessibility;
        if (readonly) pp.readonly = readonly;
        if (override) pp.override = override;
        if (elt.type !== "Identifier" && elt.type !== "AssignmentPattern") {
          this.raise(
            TSErrors.UnsupportedParameterPropertyKind,
            startLoc || decorators[0],
          );
        }
        pp.parameter = elt as any as N.Identifier | N.AssignmentPattern;
        return this.finishNode(pp, "TSParameterProperty");
      }

      if (decorators.length) {
        // @ts-expect-error decorators are not defined on VoidPattern
        left.decorators = decorators;
      }

      return elt;
    }

    isSimpleParameter(
      node: N.FunctionParameter | N.TSParameterProperty,
    ): boolean {
      return (
        (node.type === "TSParameterProperty" &&
          super.isSimpleParameter(node.parameter)) ||
        super.isSimpleParameter(node)
      );
    }

    tsDisallowOptionalPattern(
      node: Undone<N.Function | N.TSDeclareMethod | N.TSDeclareFunction>,
    ) {
      for (const param of node.params) {
        if (
          param.type !== "Identifier" &&
          (param as any).optional &&
          !this.state.isAmbientContext
        ) {
          this.raise(TSErrors.PatternIsOptional, param);
        }
      }
    }

    setArrowFunctionParameters(
      node: Undone<N.ArrowFunctionExpression>,
      params: N.Expression[],
      trailingCommaLoc?: Position | null,
    ): void {
      super.setArrowFunctionParameters(node, params, trailingCommaLoc);
      this.tsDisallowOptionalPattern(node);
    }

    parseFunctionBodyAndFinish<
      T extends N.Function | N.TSDeclareMethod | N.TSDeclareFunction,
    >(node: Undone<T>, type: T["type"], isMethod: boolean = false): T {
      if (this.match(tt.colon)) {
        node.returnType = this.tsParseTypeOrTypePredicateAnnotation(tt.colon);
      }

      const bodilessType =
        type === "FunctionDeclaration"
          ? "TSDeclareFunction"
          : type === "ClassMethod" || type === "ClassPrivateMethod"
            ? "TSDeclareMethod"
            : undefined;
      if (bodilessType && !this.match(tt.braceL) && this.isLineTerminator()) {
        if (
          bodilessType === "TSDeclareMethod" &&
          (node as Undone<N.TSDeclareMethod>).kind === "constructor"
        ) {
          for (const param of node.params) {
            if (param.type === "TSParameterProperty") {
              this.raise(TSErrors.UnexpectedParameterModifier, param);
            } else if (param.type === "AssignmentPattern") {
              this.raise(TSErrors.UnexpectedParameterInitializer, param);
            }
          }
        } else {
          for (const param of node.params) {
            if (param.type === "AssignmentPattern") {
              this.raise(TSErrors.UnexpectedParameterInitializer, param);
            }
          }
        }
        return this.finishNode(node, bodilessType);
      }
      if (bodilessType && this.state.isAmbientContext) {
        // Here we throw from the start of block statement `{` rather than the start of node,
        // because estree wraps the implementation within the `value` node, which starts from
        // the parameters rather than the class method key.
        this.raise(
          TSErrors.DeclareFunctionHasImplementation,
          this.state.startLoc,
        );
        if (
          bodilessType === "TSDeclareFunction" &&
          (node as Undone<N.FunctionDeclaration>).declare
        ) {
          return super.parseFunctionBodyAndFinish(node, bodilessType, isMethod);
        }
      }
      this.tsDisallowOptionalPattern(node);

      return super.parseFunctionBodyAndFinish(node, type, isMethod);
    }

    registerFunctionStatementId(node: N.NormalFunction): void {
      if (!node.body && node.id) {
        // Function ids are validated after parsing their body.
        // For bodiless function, we need to do it here.
        this.checkIdentifier(node.id, BindingFlag.TYPE_TS_AMBIENT);
      } else {
        super.registerFunctionStatementId(node);
      }
    }

    tsCheckForInvalidTypeCasts(
      items: (
        | N.Expression
        | N.TSTypeCastExpression
        | N.SpreadElement
        | N.ArgumentPlaceholder
        | null
      )[],
    ) {
      items.forEach(node => {
        if (node?.type === "TSTypeCastExpression") {
          this.raise(TSErrors.UnexpectedTypeAnnotation, node.typeAnnotation);
        }
      });
    }

    toReferencedList(
      exprList: (N.Expression | null)[],
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      isInParens?: boolean,
    ): (N.Expression | null)[] {
      // Handles invalid scenarios like: `f(a:b)`, `(a:b);`, and `(a:b,c:d)`.
      //
      // Note that `f<T>(a:b)` goes through a different path and is handled
      // in `parseSubscript` directly.
      this.tsCheckForInvalidTypeCasts(exprList);
      return exprList;
    }

    parseArrayLike(
      close: TokenType,
      refExpressionErrors?: ExpressionErrors | null,
    ): N.ArrayExpression {
      const node = super.parseArrayLike(close, refExpressionErrors);

      if (node.type === "ArrayExpression") {
        this.tsCheckForInvalidTypeCasts(node.elements);
      }

      return node;
    }

    parseSubscript(
      base: N.Expression,
      startLoc: Position,
      noCalls: boolean | undefined | null,
      state: N.ParseSubscriptState,
    ): N.Expression {
      if (!this.hasPrecedingLineBreak() && this.match(tt.bang)) {
        // When ! is consumed as a postfix operator (non-null assertion),
        // disallow JSX tag forming after. e.g. When parsing `p! < n.p!`
        // `<n.p` can not be a start of JSX tag
        this.state.canStartJSXElement = false;
        this.next();

        const nonNullExpression =
          this.startNodeAt<N.TSNonNullExpression>(startLoc);
        nonNullExpression.expression = base;
        return this.finishNode(nonNullExpression, "TSNonNullExpression");
      }

      let isOptionalCall = false;
      if (
        this.match(tt.questionDot) &&
        this.lookaheadCharCode() === charCodes.lessThan
      ) {
        if (noCalls) {
          state.stop = true;
          return base;
        }
        state.optionalChainMember = isOptionalCall = true;
        this.next();
      }

      // handles 'f<<T>'
      if (this.match(tt.lt) || this.match(tt.bitShiftL)) {
        let missingParenErrorLoc;
        let parsingAsyncArrow = true;
        // tryParse is expensive, so avoid if not necessary.
        // There are number of things we are going to "maybe" parse, like type arguments on
        // tagged template expressions. If any of them fail, walk it back and continue.
        const parseAttempt = () => {
          if (!noCalls && this.atPossibleAsyncArrow(base)) {
            // Almost certainly this is a generic async function `async <T>() => ...
            // But it might be a call with a type argument `async<T>();`
            const asyncArrowFn =
              this.tsTryParseGenericAsyncArrowFunction(startLoc);
            if (asyncArrowFn) {
              state.stop = true;
              return asyncArrowFn;
            }
          }

          parsingAsyncArrow = false;
          const typeArguments = this.tsParseTypeArgumentsInExpression();
          if (!typeArguments) return;

          if (isOptionalCall && !this.match(tt.parenL)) {
            missingParenErrorLoc = this.state.curPosition();
            return;
          }

          if (tokenIsTemplate(this.state.type)) {
            const result = super.parseTaggedTemplateExpression(
              base,
              startLoc,
              state,
            );

            result.typeArguments = typeArguments;

            return result;
          }

          if (!noCalls && this.eat(tt.parenL)) {
            const node = this.startNodeAt<
              N.CallExpression | N.OptionalCallExpression
            >(startLoc);
            node.callee = base;
            node.arguments = this.parseCallExpressionArguments();

            // Handles invalid case: `f<T>(a:b)`
            this.tsCheckForInvalidTypeCasts(node.arguments);

            node.typeArguments = typeArguments;

            if (state.optionalChainMember) {
              (node as Undone<N.OptionalCallExpression>).optional =
                isOptionalCall;
            }

            return this.finishCallExpression(node, state.optionalChainMember);
          }

          const tokenType = this.state.type;
          if (
            // a<b>>c is not (a<b>)>c, but a<(b>>c)
            tokenType === tt.gt ||
            // a<b>>>c is not (a<b>)>>c, but a<(b>>>c)
            tokenType === tt.bitShiftR ||
            // a<b>c is (a<b)>c
            (tokenType !== tt.parenL &&
              tokenType !== tt._as &&
              tokenType !== tt._satisfies &&
              tokenCanStartExpression(tokenType) &&
              !this.hasPrecedingLineBreak())
          ) {
            // Bail out.
            return;
          }

          const node = this.startNodeAt<N.TSInstantiationExpression>(startLoc);
          node.expression = base;

          node.typeArguments = typeArguments;

          return this.finishNode(node, "TSInstantiationExpression");
        };
        // Keep abort in this small callback so it can be inlined.
        const attempt = this.tryParse<N.Expression>(
          abort => parseAttempt() || abort(),
        );

        if (
          attempt.thrown &&
          parsingAsyncArrow &&
          this.tsShouldKeepArrowErrorAt(
            attempt.error,
            this.offsetToSourcePos(startLoc.index),
          )
        ) {
          throw attempt.error;
        }
        const result = attempt.node;
        if (result && attempt.error) this.state = attempt.failState!;
        if (missingParenErrorLoc) {
          this.unexpected(missingParenErrorLoc, tt.parenL);
        }

        if (result) {
          if (result.type === "TSInstantiationExpression") {
            if (
              this.match(tt.dot) ||
              (this.match(tt.questionDot) &&
                this.lookaheadCharCode() !== charCodes.leftParenthesis)
            ) {
              this.raise(
                TSErrors.InvalidPropertyAccessAfterInstantiationExpression,
                this.state.startLoc,
              );
            }
            if (!this.match(tt.dot) && !this.match(tt.questionDot)) {
              // If TSInstantiationExpression is not followed by . / ?.,
              // it must be the end of a subscript chain. Note that `(` already forms
              // call expression arguments
              result.expression = super.stopParseSubscript(base, state);
            }
          }
          return result;
        }
      }

      return super.parseSubscript(base, startLoc, noCalls, state);
    }

    parseNewCallee(node: N.NewExpression): void {
      super.parseNewCallee(node);

      const { callee } = node;
      if (
        callee.type === "TSInstantiationExpression" &&
        !callee.extra?.parenthesized
      ) {
        node.typeArguments = callee.typeArguments;

        node.callee = callee.expression;
      }
    }

    parseExprOpSuffix(
      left: N.Expression,
      leftStartLoc: Position,
      minPrec: number,
    ): N.Expression | null {
      let isSatisfies: boolean;
      if (
        tokenOperatorPrecedence(tt._in) > minPrec &&
        !this.hasPrecedingLineBreak() &&
        (this.isContextual(tt._as) ||
          (isSatisfies = this.isContextual(tt._satisfies)))
      ) {
        const node = this.startNodeAt<
          N.TSAsExpression | N.TSSatisfiesExpression
        >(leftStartLoc);
        node.expression = left;
        node.typeAnnotation = this.tsInType(() => {
          this.next(); // "as" or "satisfies"
          if (this.match(tt._const)) {
            if (isSatisfies) {
              this.raise(Errors.UnexpectedKeyword, this.state.startLoc, {
                keyword: "const",
              });
            }
            return this.tsParseTypeReference();
          }

          return this.tsParseType();
        });
        const result = this.finishNode(
          node,
          isSatisfies! ? "TSSatisfiesExpression" : "TSAsExpression",
        );
        // rescan `<`, `>` because they were scanned when this.state.inType was true
        this.reScan_lt_gt();
        return result;
      }

      return super.parseExprOpSuffix(left, leftStartLoc, minPrec);
    }

    checkReservedWord(
      word: string,
      startLoc: number,
      checkKeywords: boolean,
      isBinding: boolean,
    ): void {
      // Strict mode words may be allowed as in `declare namespace N { const static: number; }`.
      // And we have a type checker anyway, so don't bother having the parser do it.
      if (!this.state.isAmbientContext) {
        super.checkReservedWord(word, startLoc, checkKeywords, isBinding);
      }
    }

    /*
    Don't bother doing this check in TypeScript code because:
    1. We may have a nested export statement with the same name:
      export const x = 0;
      export namespace N {
        export const x = 1;
      }
    2. We have a type checker to warn us about this sort of thing.
    */
    checkDuplicateExports() {}

    isPotentialImportPhase(isExport: boolean): boolean {
      if (super.isPotentialImportPhase(isExport)) return true;
      if (this.isContextual(tt._type)) {
        const ch = this.lookaheadCharCode();
        return isExport
          ? ch === charCodes.leftCurlyBrace || ch === charCodes.asterisk
          : ch !== charCodes.equalsTo;
      }
      return !isExport && this.isContextual(tt._typeof);
    }

    applyImportPhase(
      node: Undone<N.ImportDeclaration | N.ExportNamedDeclaration>,
      isExport: boolean,
      phase: string | null,
      loc?: number,
    ): void {
      super.applyImportPhase(node, isExport, phase, loc);
      if (isExport) {
        (node as N.ExportNamedDeclaration).exportKind =
          phase === "type" ? "type" : "value";
      } else {
        (node as N.ImportDeclaration).importKind =
          phase === "type" || phase === "typeof" ? phase : "value";
      }
    }

    parseImport(
      node: Undone<N.ImportDeclaration | N.TSImportEqualsDeclaration>,
    ): N.AnyImport {
      if (this.match(tt.string)) {
        node.importKind = "value";
        if (this.scope.inTSNamespace) {
          this.raise(TSErrors.ImportInTSNamespace, node);
        }
        return super.parseImport(node as Undone<N.ImportDeclaration>);
      }

      let importNode;
      if (
        tokenIsIdentifier(this.state.type) &&
        this.lookaheadCharCode() === charCodes.equalsTo
      ) {
        node.importKind = "value";
        const result = this.tsParseImportEqualsDeclaration(
          node as Undone<N.TSImportEqualsDeclaration>,
        );
        if (
          this.scope.inTSNamespace &&
          result.moduleReference.type === "TSExternalModuleReference"
        ) {
          this.raise(TSErrors.ImportInTSNamespace, node);
        }
        return result;
      } else if (this.isContextual(tt._type)) {
        const maybeDefaultIdentifier = this.parseMaybeImportPhase(
          node,
          /* isExport */ false,
        );
        if (this.lookaheadCharCode() === charCodes.equalsTo) {
          if (this.scope.inTSNamespace) {
            this.raise(TSErrors.ImportInTSNamespace, node);
          }
          return this.tsParseImportEqualsDeclaration(
            node as Undone<N.TSImportEqualsDeclaration>,
            maybeDefaultIdentifier,
          );
        } else {
          importNode = super.parseImportSpecifiersAndAfter(
            node as Undone<N.ImportDeclaration>,
            maybeDefaultIdentifier,
          );
        }
      } else {
        importNode = super.parseImport(
          node as Undone<N.ImportDeclaration>,
        ) as N.ImportDeclaration;
      }

      // `import type` can only be used on imports with named imports or with a
      // default import - but not both
      if (
        importNode.importKind === "type" &&
        importNode.specifiers.length > 1 &&
        importNode.specifiers[0].type === "ImportDefaultSpecifier"
      ) {
        this.raise(TSErrors.TypeImportCannotSpecifyDefaultAndNamed, importNode);
      } else if (this.scope.inTSNamespace) {
        this.raise(TSErrors.ImportInTSNamespace, importNode);
      }

      return importNode;
    }

    parseExport(
      node: Undone<
        | N.ExportDefaultDeclaration
        | N.ExportAllDeclaration
        | N.ExportNamedDeclaration
      >,
      decorators: N.Decorator[] | null,
    ): N.AnyExport {
      if (this.match(tt._import)) {
        // `export import A = B;`
        const nodeImportEquals = this.startNode<N.TSImportEqualsDeclaration>();
        this.next(); // eat `tt._import`
        let maybeDefaultIdentifier: N.Identifier | null = null;
        if (
          this.isContextual(tt._type) &&
          // We pass false here, because we are parsing an `import ... =`
          this.isPotentialImportPhase(/* isExport */ false)
        ) {
          maybeDefaultIdentifier = this.parseMaybeImportPhase(
            nodeImportEquals,
            /* isExport */ false,
          );
        } else {
          nodeImportEquals.importKind = "value";
        }
        const declaration = this.tsParseImportEqualsDeclaration(
          nodeImportEquals,
          maybeDefaultIdentifier,
          BindingFlag.TYPE_TS_VALUE_IMPORT | BindingFlag.FLAG_TS_EXPORT_ONLY,
        );

        (node as Undone<N.ExportNamedDeclaration>).attributes = [];
        (node as Undone<N.ExportNamedDeclaration>).declaration = declaration;
        (node as Undone<N.ExportNamedDeclaration>).exportKind = "value";
        (node as Undone<N.ExportNamedDeclaration>).source = null;
        (node as Undone<N.ExportNamedDeclaration>).specifiers = [];
        return this.finishNode(node, "ExportNamedDeclaration");
      } else if (this.eat(tt.eq)) {
        // `export = x;`
        const assign = node as Undone<N.TSExportAssignment>;
        assign.expression = super.parseExpression();
        this.semicolon();
        this.sawUnambiguousESM = true;
        if (this.scope.inTSNamespace) {
          this.raise(TSErrors.ExportAssignmentInTSNamespace, assign);
        }
        return this.finishNode(assign, "TSExportAssignment");
      } else if (this.eatContextual(tt._as)) {
        // `export as namespace A;`
        const decl = node as Undone<N.TSNamespaceExportDeclaration>;
        // See `parseNamespaceExportDeclaration` in TypeScript's own parser
        this.expectContextual(tt._namespace);
        decl.id = this.parseIdentifier();
        this.checkIdentifier(decl.id, BindingFlag.TYPE_LEXICAL);
        this.semicolon();
        if (this.scope.inTSNamespace) {
          this.raise(TSErrors.NamespaceExportInTSNamespace, decl);
        }
        return this.finishNode(decl, "TSNamespaceExportDeclaration");
      } else {
        const result = super.parseExport(node, decorators);
        if (
          this.scope.inTSNamespace &&
          (result.type !== "ExportNamedDeclaration" ||
            result.source ||
            (!result.declaration && !this.state.isAmbientContext))
        ) {
          this.raise(TSErrors.ExportInTSNamespace, result);
        }
        return result;
      }
    }

    isAbstractClass(): boolean {
      return (
        this.isContextual(tt._abstract) && this.isLookaheadContextual("class")
      );
    }

    parseExportDefaultExpression(): N.ExportDefaultDeclaration["declaration"] {
      if (this.isAbstractClass()) {
        const cls = this.startNode<N.ClassDeclaration>();
        this.next(); // Skip "abstract"
        cls.abstract = true;
        return this.parseClass(cls, true, true);
      }

      // export default interface allowed in:
      // https://github.com/Microsoft/TypeScript/pull/16040
      if (this.match(tt._interface)) {
        const result = this.tsParseInterfaceDeclaration(
          this.startNode<N.TSInterfaceDeclaration>(),
        );
        if (result) return result;
      }

      return super.parseExportDefaultExpression();
    }

    parseVarStatement(
      node: N.VariableDeclaration,
      kind: "var" | "let" | "const" | "using" | "await using",
      allowMissingInitializer: boolean = false,
    ) {
      const { isAmbientContext } = this.state;
      const declaration = super.parseVarStatement(
        node,
        kind,
        allowMissingInitializer || isAmbientContext,
      );

      // If node.declare is true, the error has already been raised in tsTryParseDeclare.
      if (
        isAmbientContext &&
        !node.declare &&
        (kind === "using" || kind === "await using")
      ) {
        this.raiseOverwrite(
          TSErrors.UsingDeclarationInAmbientContext,
          node,
          kind,
        );
        return declaration;
      }

      for (const declarator of declaration.declarations) {
        const { id, init, definite } = declarator;
        if (definite) {
          if (init) {
            this.raise(TSErrors.DeclaratorDefiniteAssertionWithInitializer, id);
            // @ts-expect-error typeAnnotation is not defined on VoidPattern
          } else if (!id.typeAnnotation) {
            this.raise(
              TSErrors.DeclaratorDefiniteAssertionRequiresTypeAnnotation,
              id,
            );
          }
        }

        if (isAmbientContext && init) {
          // var and let aren't ever allowed initializers.
          // @ts-expect-error typeAnnotation is not defined on VoidPattern
          if (kind === "var" || kind === "let" || !!id.typeAnnotation) {
            this.raise(TSErrors.InitializerNotAllowedInAmbientContext, init);
          } else if (
            !isValidAmbientConstInitializer(init, this.hasPlugin("estree"))
          ) {
            this.raise(
              TSErrors.ConstInitializerMustBeStringOrNumericLiteralOrLiteralEnumReference,
              init,
            );
          }
        }
      }

      return declaration;
    }

    parseStatementContent(
      flags: ParseStatementFlag,
      decorators: N.Decorator[] | null,
    ): N.Statement {
      const allowDeclaration = !!(flags & ParseStatementFlag.AllowDeclaration);
      if (!this.state.containsEsc) {
        switch (this.state.type) {
          case tt._const: {
            if (this.isLookaheadContextual("enum")) {
              const node = this.startNode<N.TSEnumDeclaration>();
              this.next(); // eat 'const'
              return this.tsParseEnumDeclaration(node, { const: true });
            }
            break;
          }
          case tt._abstract:
          case tt._declare: {
            if (
              this.nextTokenIsIdentifierAndNotTSRelationalOperatorOnSameLine()
            ) {
              const token = this.state.type;
              const node = this.startNode<N.ExpressionStatement>();
              this.next(); // eat 'abstract' or 'declare'
              const declaration =
                token === tt._declare
                  ? this.tsTryParseDeclare(node)
                  : this.tsParseAbstractDeclaration(node, decorators);
              if (declaration) {
                if (token === tt._declare) {
                  declaration.declare = true;
                }
                return declaration;
              } else {
                // The production is invalid. Construct AST for error recovery.
                node.expression = this.createIdentifier(
                  this.startNodeAtNode<N.Identifier>(node),
                  token === tt._declare ? "declare" : "abstract",
                );
                this.semicolon(false);
                return this.finishNode(node, "ExpressionStatement");
              }
            }
            break;
          }
          case tt._enum:
            return this.tsParseEnumDeclaration(
              this.startNode<N.TSEnumDeclaration>(),
            );
          case tt._global: {
            const nextCh = this.lookaheadCharCode();
            if (nextCh === charCodes.leftCurlyBrace) {
              const node = this.startNode<N.TSModuleDeclaration>();
              return this.tsParseAmbientExternalModuleDeclaration(node);
            }
            break;
          }
          case tt._interface: {
            const result = this.tsParseInterfaceDeclaration(this.startNode());
            if (result) {
              if (!allowDeclaration) {
                this.raise(
                  TSErrors.UnexpectedTypeDeclaration,
                  result,
                  "interface",
                );
              }
              return result;
            }
            break;
          }
          case tt._module: {
            if (this.nextTokenIsStringLiteralOnSameLine()) {
              const node = this.startNode<N.TSModuleDeclaration>();
              this.next(); // eat 'module'
              return this.tsParseDeclaration(
                node,
                tt._module,
                false,
                decorators,
              ) as N.TSModuleDeclaration;
            } else if (this.nextTokenIsIdentifierOnSameLine()) {
              this.raise(
                TSErrors.InlineModuleDeclarationMustUseString,
                this.state.startLoc,
              );
              const node = this.startNode<N.TSModuleDeclaration>();
              this.next(); // eat 'module'
              return this.tsParseDeclaration(
                node,
                tt._namespace, // Parse as a namespace to allow identifier
                false,
                decorators,
              ) as N.TSModuleDeclaration;
            }
            break;
          }
          case tt._namespace: {
            if (this.nextTokenIsIdentifierOnSameLine()) {
              const node = this.startNode<N.TSModuleDeclaration>();
              this.next(); // eat 'namespace'
              return this.tsParseDeclaration(
                node,
                tt._namespace,
                false,
                decorators,
              ) as N.TSModuleDeclaration;
            }
            break;
          }
          case tt._type: {
            if (this.nextTokenIsIdentifierOnSameLine()) {
              const node = this.startNode<N.TSTypeAliasDeclaration>();
              if (!allowDeclaration) {
                this.raise(TSErrors.UnexpectedTypeDeclaration, node, "type");
              }
              this.next(); // eat 'type'
              return this.tsParseTypeAliasDeclaration(node);
            }
            break;
          }
        }
      }

      return super.parseStatementContent(flags, decorators);
    }

    parseAccessModifier(): N.Accessibility | undefined | null {
      return this.tsParseModifier(AccessModifiers);
    }

    tsHasSomeModifiers(member: any, modifiers: readonly TsModifier[]): boolean {
      return modifiers.some(modifier => {
        if (tsIsAccessModifier(modifier)) {
          return member.accessibility === modifier;
        }
        return !!member[modifier];
      });
    }

    tsIsStartOfStaticBlocks() {
      return (
        this.isContextual(tt._static) &&
        this.lookaheadCharCode() === charCodes.leftCurlyBrace
      );
    }

    parseClassMember(
      classBody: N.ClassBody,
      member: any,
      state: N.ParseClassMemberState,
    ): void {
      this.tsParseModifiers(
        ClassMemberModifiers,
        TSErrors.InvalidModifierOnTypeParameterPositions,
        member,
        true,
      );

      const callParseClassMemberWithIsStatic = () => {
        if (this.tsIsStartOfStaticBlocks()) {
          this.next(); // eat "static"
          this.next(); // eat "{"
          if (
            this.tsHasSomeModifiers(member, [
              "declare",
              "private",
              "public",
              "protected",
              "override",
              "abstract",
              "readonly",
              "static",
            ])
          ) {
            this.raise(
              TSErrors.StaticBlockCannotHaveModifier,
              this.state.curPosition(),
            );
          }
          super.parseClassStaticBlock(classBody, member as N.StaticBlock);
        } else {
          this.parseClassMemberWithIsStatic(
            classBody,
            member,
            state,
            !!member.static,
          );
        }
      };
      if (member.declare) {
        this.tsInAmbientContext(callParseClassMemberWithIsStatic);
      } else {
        callParseClassMemberWithIsStatic();
      }

      if (
        member.decorators &&
        member.decorators.length > 0 &&
        !this.hasPlugin("decorators-legacy")
      ) {
        if (
          member.type === "TSAbstractMethodDefinition" ||
          member.type === "TSDeclareMethod"
        ) {
          this.raise(TSErrors.DecoratorAbstractMethod, member, {
            kind: "abstract method",
          });
        } else if (
          (member.type === "ClassProperty" && member.abstract) ||
          (member.type === "ClassProperty" && member.declare) ||
          member.type === "TSAbstractPropertyDefinition" ||
          (member.type === "PropertyDefinition" && member.declare)
        ) {
          this.raise(TSErrors.DecoratorAbstractMethod, member, {
            kind: member.declare
              ? ("declare field" as const)
              : ("abstract field" as const),
          });
        }
      }
    }

    parseClassMemberWithIsStatic(
      classBody: N.ClassBody,
      member: Undone<N.ClassMember | N.TSIndexSignature>,
      state: N.ParseClassMemberState,
      isStatic: boolean,
    ): void {
      const idx = this.tsTryParseIndexSignature(
        member as Undone<N.TSIndexSignature>,
      );
      if (idx) {
        classBody.body.push(idx);

        if ((member as any).abstract) {
          this.raise(TSErrors.IndexSignatureHasAbstract, member);
        }
        if ((member as any).accessibility) {
          this.raise(TSErrors.IndexSignatureHasAccessibility, member, {
            modifier: (member as any).accessibility,
          });
        }
        if ((member as any).declare) {
          this.raise(TSErrors.IndexSignatureHasDeclare, member);
        }
        if ((member as any).override) {
          this.raise(TSErrors.IndexSignatureHasOverride, member);
        }

        return;
      }

      if (!this.state.inAbstractClass && (member as any).abstract) {
        this.raise(TSErrors.NonAbstractClassHasAbstractMethod, member);
      }

      if ((member as any).override) {
        if (!state.hadSuperClass) {
          this.raise(TSErrors.OverrideNotInSubClass, member);
        }
      }

      /*:: invariant(member.type !== "TSIndexSignature") */

      super.parseClassMemberWithIsStatic(
        classBody,
        member as Undone<N.ClassMember>,
        state,
        isStatic,
      );
    }

    parsePostMemberNameModifiers(
      methodOrProp: Undone<
        N.ClassMethod | N.ClassProperty | N.ClassPrivateProperty
      >,
    ): void {
      const optional = this.eat(tt.question);
      if (optional) methodOrProp.optional = true;

      if ((methodOrProp as any).readonly && this.match(tt.parenL)) {
        this.raise(TSErrors.ClassMethodHasReadonly, methodOrProp);
      }

      if ((methodOrProp as any).declare && this.match(tt.parenL)) {
        this.raise(TSErrors.ClassMethodHasDeclare, methodOrProp);
      }
    }

    // export type
    // Should be true for anything parsed by `tsTryParseExportDeclaration`.
    shouldParseExportDeclaration(): boolean {
      if (this.tsIsDeclarationStart()) return true;
      return super.shouldParseExportDeclaration();
    }

    // An apparent conditional expression could actually be an optional parameter in an arrow function.
    parseConditional(
      expr: N.Expression,
      startLoc: Position,
      refExpressionErrors?: ExpressionErrors | null,
    ): N.Expression {
      if (!this.match(tt.question)) return expr;

      if (refExpressionErrors != null) {
        const nextCh = this.lookaheadCharCode();
        // These tokens cannot start an expression, so if one of them follows
        // ? then we are probably in an arrow function parameters list and we
        // don't parse the conditional expression.
        if (
          nextCh === charCodes.comma || // (a?, b) => c
          nextCh === charCodes.equalsTo || // (a? = b) => c
          nextCh === charCodes.colon || // (a?: b) => c
          nextCh === charCodes.rightParenthesis // (a?) => c
        ) {
          this.setOptionalParametersError(refExpressionErrors);
          return expr;
        }
      }

      const startPos = this.offsetToSourcePos(startLoc.index);
      const isRestricted = this.tsIsArrowReturnTypeRestrictedAt(startPos);
      const allowsReturnType =
        isRestricted && this.state.tsArrowReturnTypeAllowed;

      this.next(); // eat `?`
      const node = this.startNodeAt<N.ConditionalExpression>(startLoc);
      node.test = expr;
      // In `a ? (b) : c => d`, the `:` is the conditional's separator rather
      // than a return type annotation for `(b) => d`. Like TypeScript, only
      // parse a return type in the consequent if the arrow function is then
      // followed by `:`, as in `a ? (b): c => d : e`.
      node.consequent = this.tsParseWithRestrictedArrowReturnType(() =>
        this.parseMaybeAssignAllowIn(),
      );
      this.expect(tt.colon);
      // The alternate inherits the restriction from the conditional itself:
      //   a ? b ? c : (d) : e => f
      node.alternate = isRestricted
        ? this.tsParseWithRestrictedArrowReturnType(
            () => this.parseMaybeAssign(),
            allowsReturnType,
          )
        : this.parseMaybeAssign();
      return this.finishNode(node, "ConditionalExpression");
    }

    // The innermost restriction is the only one that can apply to the
    // current expression. Scoped parser calls save and restore outer values.
    tsIsArrowReturnTypeRestrictedAt(sourcePos: number): boolean {
      return this.state.tsArrowReturnTypeRestrictionAt === sourcePos;
    }

    // Restrict the return type of an arrow function at the given source position.
    // If allowsReturnType is true, it only has to have valid parameters, as in the
    // body of `a ? () => ((b)) : c => d`: unambiguous parameters don't restrict
    // the return type of the arrow functions in their body, but `((b))` can't be
    // parameters. Otherwise, it also has to be followed by `:`.
    tsRestrictArrowReturnTypeAt(
      sourcePos: number,
      allowsReturnType: boolean,
      genericParams: boolean = false,
    ) {
      this.state.tsArrowReturnTypeRestrictionAt = sourcePos;
      this.state.tsArrowReturnTypeAllowed = allowsReturnType;
      this.state.tsGenericArrowParams = genericParams;
    }

    // Parse an expression starting at the current position, restricting the
    // return type of an arrow function at its start.
    tsParseWithRestrictedArrowReturnType<T>(
      parse: () => T,
      allowsReturnType: boolean = false,
      genericParams: boolean = false,
    ): T {
      const oldAllowed = this.state.tsArrowReturnTypeAllowed;
      const oldGeneric = this.state.tsGenericArrowParams;
      const oldStart = this.state.tsArrowReturnTypeRestrictionAt;
      this.tsRestrictArrowReturnTypeAt(
        this.state.start,
        allowsReturnType,
        genericParams,
      );
      const result = parse();
      this.state.tsArrowReturnTypeRestrictionAt = oldStart;
      this.state.tsArrowReturnTypeAllowed = oldAllowed;
      this.state.tsGenericArrowParams = oldGeneric;
      return result;
    }

    // Note: These "type casts" are *not* valid TS expressions.
    // But we parse them here and change them when completing the arrow function.
    parseParenItem<
      T extends
        N.Expression | N.RestElement | N.SpreadElement | N.TSTypeCastExpression,
    >(node: T, startLoc: Position): T | N.TSTypeCastExpression {
      const newNode = super.parseParenItem(node, startLoc);
      if (this.eat(tt.question)) {
        (newNode as N.Identifier).optional = true;
        // Include question mark in location of node
        // Don't use this.finishNode() as otherwise we might process comments twice and
        // include already consumed parens
        this.resetEndLocation(node);
      }

      if (this.match(tt.colon)) {
        const typeCastNode = this.startNodeAt<N.TSTypeCastExpression>(startLoc);
        typeCastNode.expression = node as N.Expression;
        typeCastNode.typeAnnotation = this.tsParseTypeAnnotation();

        return this.finishNode(typeCastNode, "TSTypeCastExpression");
      }

      return node;
    }

    parseExportDeclaration(
      node: N.ExportNamedDeclaration,
    ): N.ExportNamedDeclaration["declaration"] | undefined {
      if (!this.state.isAmbientContext && this.isContextual(tt._declare)) {
        return this.tsInAmbientContext(() => this.parseExportDeclaration(node));
      }

      // Store original location
      const startLoc = this.state.startLoc;

      const isDeclare = this.eatContextual(tt._declare);

      if (
        isDeclare &&
        (this.isContextual(tt._declare) || !this.shouldParseExportDeclaration())
      ) {
        throw this.raise(
          TSErrors.ExpectedAmbientAfterExportDeclare,
          this.state.startLoc,
        );
      }

      const isIdentifier = tokenIsIdentifier(this.state.type);
      const declaration: N.ExportNamedDeclaration["declaration"] | undefined =
        (isIdentifier && this.tsTryParseExportDeclaration()) ||
        super.parseExportDeclaration(node);

      if (!declaration) return null;

      if (
        declaration.type === "TSInterfaceDeclaration" ||
        declaration.type === "TSTypeAliasDeclaration" ||
        isDeclare
      ) {
        node.exportKind = "type";
      }

      if (isDeclare && declaration.type !== "TSImportEqualsDeclaration") {
        // Reset location to include `declare` in range
        this.resetStartLocation(declaration, startLoc);

        // @ts-expect-error todo: refine typings here
        declaration.declare = true;
      }

      return declaration;
    }

    parseClassId(
      node: Undone<N.Class>,
      isStatement: boolean,
      optionalId?: boolean | null,
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      bindingType?: BindingFlag,
    ): void {
      if ((!isStatement || optionalId) && this.isContextual(tt._implements)) {
        node.id = null;
        return;
      }

      super.parseClassId(
        node,
        isStatement,
        optionalId,
        (node as any).declare
          ? BindingFlag.TYPE_TS_AMBIENT
          : BindingFlag.TYPE_CLASS,
      );
      const typeParameters = this.tsTryParseTypeParameters(
        parseInOutConstTypeParameter,
      );
      if (typeParameters) node.typeParameters = typeParameters;
    }

    parseClassPropertyAnnotation(
      node: Undone<
        N.ClassProperty | N.ClassPrivateProperty | N.ClassAccessorProperty
      >,
    ): void {
      if (!node.optional) {
        if (this.eat(tt.bang)) {
          node.definite = true;
        } else if (this.eat(tt.question)) {
          node.optional = true;
        }
      }

      const type = this.tsTryParseTypeAnnotation();
      if (type) node.typeAnnotation = type;
      if (node.definite) {
        if (this.match(tt.eq)) {
          this.raise(TSErrors.DeclaratorDefiniteAssertionWithInitializer, node);
        } else if (!type) {
          this.raise(
            TSErrors.DeclaratorDefiniteAssertionRequiresTypeAnnotation,
            node,
          );
        }
      }
    }

    parseClassProperty(node: Undone<N.ClassProperty>): N.ClassProperty {
      this.parseClassPropertyAnnotation(node);

      if (
        this.state.isAmbientContext &&
        !(node.readonly && !node.typeAnnotation) &&
        this.match(tt.eq)
      ) {
        this.raise(
          TSErrors.DeclareClassFieldHasInitializer,
          this.state.startLoc,
        );
      }
      if (node.abstract && this.match(tt.eq)) {
        const { key } = node;
        this.raise(
          TSErrors.AbstractPropertyHasInitializer,
          this.state.startLoc,
          {
            propertyName:
              key.type === "Identifier" && !node.computed
                ? key.name
                : `[${this.input.slice(this.offsetToSourcePos(key.start!), this.offsetToSourcePos(key.end!))}]`,
          },
        );
      }

      return super.parseClassProperty(node);
    }

    parseClassPrivateProperty(
      node: Undone<N.ClassPrivateProperty>,
    ): N.ClassPrivateProperty {
      // @ts-expect-error abstract is not allowed on ClassPrivateProperty, here
      // we parse it and throw a recoverable error
      if (node.abstract) {
        this.raise(TSErrors.PrivateElementHasAbstract, node);
      }

      // @ts-expect-error accessibility is not allowed on ClassPrivateProperty, here
      // we parse it and throw a recoverable error
      if (node.accessibility) {
        this.raise(TSErrors.PrivateElementHasAccessibility, node, {
          // @ts-expect-error accessibility is not allowed on ClassPrivateProperty, here
          // we parse it and throw a recoverable error
          modifier: node.accessibility,
        });
      }

      this.parseClassPropertyAnnotation(node);
      return super.parseClassPrivateProperty(node);
    }

    parseClassAccessorProperty(
      node: Undone<N.ClassAccessorProperty>,
    ): N.ClassAccessorProperty {
      this.parseClassPropertyAnnotation(node);
      if (node.optional) {
        this.raise(TSErrors.AccessorCannotBeOptional, node);
      }
      return super.parseClassAccessorProperty(node);
    }

    pushClassMethod(
      classBody: Undone<N.ClassBody>,
      method: Undone<N.ClassMethod>,
      isGenerator: boolean,
      isAsync: boolean,
      isConstructor: boolean,
      allowsDirectSuper: boolean,
    ): void {
      const typeParameters = this.tsTryParseTypeParameters(
        parseConstTypeParameter,
      );
      if (typeParameters && isConstructor) {
        this.raise(TSErrors.ConstructorHasTypeParameters, typeParameters);
      }

      // @ts-expect-error declare is not defined on ClassMethod
      const { declare = false, kind } = method;

      if (declare && (kind === "get" || kind === "set")) {
        this.raise(TSErrors.DeclareAccessor, method, { kind });
      }
      if (typeParameters) method.typeParameters = typeParameters;
      super.pushClassMethod(
        classBody,
        method,
        isGenerator,
        isAsync,
        isConstructor,
        allowsDirectSuper,
      );
    }

    pushClassPrivateMethod(
      classBody: Undone<N.ClassBody>,
      method: Undone<N.ClassPrivateMethod>,
      isGenerator: boolean,
      isAsync: boolean,
    ): void {
      const typeParameters = this.tsTryParseTypeParameters(
        parseConstTypeParameter,
      );
      if (typeParameters) method.typeParameters = typeParameters;
      super.pushClassPrivateMethod(classBody, method, isGenerator, isAsync);
    }

    declareClassPrivateMethodInScope(
      node: N.ClassPrivateMethod | N.TSDeclareMethod,
      kind: number,
    ) {
      if (node.type === "TSDeclareMethod") return;
      // This happens when using the "estree" plugin.
      if (
        (node as N.Node).type === "MethodDefinition" &&
        (node as unknown as N.EstreeMethodDefinition).value.body == null
      ) {
        return;
      }

      super.declareClassPrivateMethodInScope(node, kind);
    }

    parseClassSuper(node: Undone<N.Class>): void {
      super.parseClassSuper(node);
      if (node.superClass) {
        if (node.superClass.type === "TSInstantiationExpression") {
          const tsInstantiationExpression = node.superClass;
          const superClass = tsInstantiationExpression.expression;
          // Take comments because the TSInstantiationExpression node will be removed from the AST.
          this.takeSurroundingComments(
            superClass,
            superClass.start!,
            superClass.end!,
          );

          const superTypeArguments = tsInstantiationExpression.typeArguments!;
          this.takeSurroundingComments(
            superTypeArguments,
            superTypeArguments.start!,
            superTypeArguments.end!,
          );

          node.superClass = superClass;
          node.superTypeArguments = superTypeArguments;
        } else if (this.match(tt.lt) || this.match(tt.bitShiftL)) {
          // handle `extends f<<T>`
          node.superTypeArguments = this.tsParseTypeArgumentsInExpression();
        }
      }

      if (this.eatContextual(tt._implements)) {
        node.implements = this.tsParseHeritageClause("implements");
      }
    }

    parseObjPropValue<T extends N.ObjectMember>(
      prop: Undone<T>,
      startLoc: Position | undefined | null,
      isGenerator: boolean,
      isAsync: boolean,
      isPattern: boolean,
      isAccessor: boolean,
      refExpressionErrors?: ExpressionErrors | null,
    ): T {
      const typeParameters = this.tsTryParseTypeParameters(
        parseConstTypeParameter,
      );
      if (typeParameters)
        (prop as Undone<N.ObjectMethod>).typeParameters = typeParameters;

      return super.parseObjPropValue(
        prop,
        startLoc,
        isGenerator,
        isAsync,
        isPattern,
        isAccessor,
        refExpressionErrors,
      );
    }

    parseFunctionParams(
      node: Undone<N.Function>,
      isConstructor: boolean,
    ): void {
      const typeParameters = this.tsTryParseTypeParameters(
        parseConstTypeParameter,
      );
      if (typeParameters) node.typeParameters = typeParameters;
      super.parseFunctionParams(node, isConstructor);
    }

    // `let x: number;`
    parseVarId(
      decl: Undone<N.VariableDeclarator>,
      kind: "var" | "let" | "const" | "using" | "await using",
    ): void {
      super.parseVarId(decl, kind);
      if (
        decl.id.type === "Identifier" &&
        !this.hasPrecedingLineBreak() &&
        this.eat(tt.bang)
      ) {
        decl.definite = true;
      }

      const type = this.tsTryParseTypeAnnotation();
      if (type) {
        // @ts-expect-error typeAnnotation is not defined on VoidPattern
        decl.id.typeAnnotation = type;
        this.resetEndLocation(decl.id); // set end position to end of type
      }
    }

    parseMaybeAssign(
      refExpressionErrors: ExpressionErrors | null | undefined,
      isParenItem: boolean | undefined,
    ): N.Expression | N.TSTypeCastExpression;
    parseMaybeAssign(
      refExpressionErrors?: ExpressionErrors | null,
    ): N.Expression;
    parseMaybeAssign(
      refExpressionErrors?: ExpressionErrors | null,
      isParenItem?: boolean,
    ): N.Expression | N.TSTypeCastExpression {
      const startPos = this.state.start;
      if (!this.tsIsArrowReturnTypeRestrictedAt(startPos)) {
        return this.tsParseMaybeAssign(refExpressionErrors, isParenItem);
      }

      const oldStart = this.state.tsArrowReturnTypeRestrictionAt;
      const oldAllowed = this.state.tsArrowReturnTypeAllowed;
      const oldGeneric = this.state.tsGenericArrowParams;
      const node =
        this.match(tt.parenL) ||
        this.match(tt.lt) ||
        this.isContextual(tt._async)
          ? this.tsParseMaybeArrowWithRestrictedReturnType(
              startPos,
              refExpressionErrors,
              isParenItem,
            )
          : this.tsParseMaybeAssign(refExpressionErrors, isParenItem);
      // Restore the restriction after parsing an assignment's right-hand side.
      this.state.tsArrowReturnTypeRestrictionAt = oldStart;
      this.state.tsArrowReturnTypeAllowed = oldAllowed;
      this.state.tsGenericArrowParams = oldGeneric;
      return node;
    }

    // Finish a restricted generic arrow before deciding whether an error
    // belongs to it or to an alternative interpretation of the expression.
    tsParseWithDeferredArrowErrors<T>(parse: () => T): T {
      if (this.optionFlags & OptionFlags.ErrorRecovery) return parse();
      this.optionFlags |= OptionFlags.ErrorRecovery;
      try {
        return parse();
      } finally {
        this.optionFlags &= ~OptionFlags.ErrorRecovery;
      }
    }

    tsShouldKeepArrowErrorAt(error: ParseError, startPos: number): boolean {
      if (!this.tsIsArrowReturnTypeRestrictedAt(startPos)) return false;
      const returnTypeStart = this.tsArrowReturnTypeAt.get(startPos);
      return (
        returnTypeStart !== undefined &&
        !tsIsInvalidArrowParamsError(error, returnTypeStart)
      );
    }

    // Source positions where an arrow function was parsed with a return type,
    // and where that return type starts.
    // Like noArrowAt, this is not reset when backtracking.
    tsArrowReturnTypeAt = new Map<number, number>();

    tsParseMaybeArrowWithRestrictedReturnType(
      startPos: number,
      refExpressionErrors?: ExpressionErrors | null,
      isParenItem?: boolean,
    ): N.Expression | N.TSTypeCastExpression {
      // An arrow function that might be a parenthesized expression or an
      // async call can only have a return type if it's followed by `:`.
      // Otherwise, parse it again without the return type, so that the `:`
      // is the conditional's separator: `a ? (b) : c => d`.
      // Like TypeScript's `notParenthesizedArrow`, remember in noArrowAt where
      // it isn't an arrow function, to avoid trying again when backtracking.
      if (!this.noArrowAt.has(startPos)) {
        const allowsReturnType = this.state.tsArrowReturnTypeAllowed;
        const parse = () =>
          this.tsParseMaybeAssign(refExpressionErrors, isParenItem);
        let state = this.state.clone();
        const { tokensLength } = state;
        this.tsArrowReturnTypeAt.delete(startPos);
        let result = this.tryParse(parse, state);
        const returnTypeStart = this.tsArrowReturnTypeAt.get(startPos);
        if (
          result.thrown &&
          returnTypeStart !== undefined &&
          !tsIsInvalidArrowParamsError(result.error, returnTypeStart) &&
          !(this.optionFlags & OptionFlags.ErrorRecovery)
        ) {
          // Whether the error must be reported depends on what follows the
          // arrow function: it is in `a ? b ? (c, c): d => e : f`, while it's
          // discarded in `a ? (c, c) : d => e`. Recover from it to find out.
          state = this.state.clone();
          this.optionFlags |= OptionFlags.ErrorRecovery;
          try {
            result = this.tryParse(parse, state);
          } finally {
            this.optionFlags &= ~OptionFlags.ErrorRecovery;
          }
        }
        if (result.thrown) {
          // Only parse again if the error might be caused by parsing an
          // arrow function with a return type, as in `a ? (b, b) : c => d`.
          // Otherwise, parsing again would just throw the same error.
          if (!this.tsArrowReturnTypeAt.has(startPos)) throw result.error;
        } else {
          if (result.error) this.state = result.failState!;
          const node = result.node!;
          if (
            node.type !== "ArrowFunctionExpression" ||
            !node.returnType ||
            node.extra?.parenthesized
          ) {
            return node;
          }
          // Like when an error is thrown, parse it again if the parameters are
          // not valid, as in `a ? b ? ([(c)]) : d => e : f`. This checks all the
          // errors because that one might not be the first, as in `(c, c, 1)`.
          const { start } = node.returnType;
          const hasInvalidParams =
            result.error != null &&
            this.state.errors
              .slice(state.errors.length)
              .some(error => tsIsInvalidArrowParamsError(error, start!));
          // Type parameters might also be a type assertion or type arguments,
          // unless JSX makes them unambiguous: `a ? <T>(b) : c => d`.
          const isUnambiguous = node.typeParameters
            ? this.hasPlugin("jsx")
            : tsHasUnambiguousArrowParams(node.params);
          if (
            (!hasInvalidParams && (allowsReturnType || this.match(tt.colon))) ||
            // `async(...[(a)])` is a valid call, while `(...[(a)])` is always
            // an invalid arrow function.
            (isUnambiguous && !(hasInvalidParams && node.async))
          ) {
            if (
              result.error &&
              !(this.optionFlags & OptionFlags.ErrorRecovery)
            ) {
              throw result.error;
            }
            return node;
          }
        }
        this.noArrowAt.add(startPos);
        this.state = state;
        // tryParse keeps the tokens of a parse with recoverable errors, but
        // they are discarded when parsing again.
        this.state.tokensLength = tokensLength;
      }

      return this.tsParseMaybeAssign(refExpressionErrors, isParenItem);
    }

    tsParseMaybeAssign(
      refExpressionErrors?: ExpressionErrors | null,
      isParenItem?: boolean,
    ): N.Expression | N.TSTypeCastExpression {
      // Note: When the JSX plugin is on, type assertions (`<T> x`) aren't valid syntax.

      let state: State | undefined | null;
      let jsx;
      let typeCast;

      if (
        this.hasPlugin("jsx") &&
        (this.match(tt.jsxTagStart) || this.match(tt.lt))
      ) {
        // Prefer to parse JSX if possible. But may be an arrow fn.
        state = this.state.clone();

        jsx = this.tryParse(
          () => super.parseMaybeAssign(refExpressionErrors, isParenItem),
          state,
        );

        /*:: invariant(!jsx.aborted) */
        /*:: invariant(jsx.node != null) */
        if (!jsx.error) return jsx.node!;

        // Remove `tc.j_expr` or `tc.j_oTag` from context added
        // by parsing `jsxTagStart` to stop the JSX plugin from
        // messing with the tokens
        const { context } = this.state;
        const currentContext = context[context.length - 1];
        if (currentContext === tc.j_oTag || currentContext === tc.j_expr) {
          context.pop();
        }
      }

      if (!jsx?.error && !this.match(tt.lt)) {
        return super.parseMaybeAssign(refExpressionErrors, isParenItem);
      }

      // Either way, we're looking at a '<': tt.jsxTagStart or relational.

      // If the state was cloned in the JSX parsing branch above but there
      // have been any error in the tryParse call, this.state is set to state
      // so we still need to clone it.
      if (!state || state === this.state) state = this.state.clone();

      let typeParameters: N.TSTypeParameterDeclaration | undefined | null;
      // We need to explicitly annotate 'abort' for microsoft/TypeScript#58170
      const arrow = this.tryParse((abort: () => never) => {
        const startPos = this.state.start;
        if (this.noArrowAt.has(startPos)) abort();
        // JSX makes type parameters unambiguous, and they are not tt.lt there.
        const allowsReturnType =
          !this.match(tt.lt) || this.state.tsArrowReturnTypeAllowed;
        const isRestricted = this.tsIsArrowReturnTypeRestrictedAt(startPos);
        // This is similar to TypeScript's `tryParseParenthesizedArrowFunctionExpression`.
        typeParameters = this.tsParseTypeParameters(parseConstTypeParameter);
        let expr;
        if (isRestricted) {
          const paramsStartPos = this.state.start;
          this.tsArrowReturnTypeAt.delete(paramsStartPos);
          try {
            expr = this.tsParseWithRestrictedArrowReturnType(
              () => super.parseMaybeAssign(refExpressionErrors, isParenItem),
              allowsReturnType,
              /* genericParams */ true,
            );
          } finally {
            // The outer attempt starts at '<', while the parameters start at '('.
            const returnTypeStart =
              this.tsArrowReturnTypeAt.get(paramsStartPos);
            if (returnTypeStart !== undefined) {
              this.tsArrowReturnTypeAt.set(startPos, returnTypeStart);
            }
          }
        } else {
          expr = super.parseMaybeAssign(refExpressionErrors, isParenItem);
        }

        if (
          expr.type !== "ArrowFunctionExpression" ||
          expr.extra?.parenthesized
        ) {
          abort();
        }

        // Correct TypeScript code should have at least 1 type parameter, but don't crash on bad code.
        if (typeParameters?.params.length !== 0) {
          this.resetStartLocationFromNode(expr, typeParameters);
        }
        expr.typeParameters = typeParameters;

        if (
          this.hasPlugin("jsx") &&
          expr.typeParameters.params.length === 1 &&
          !expr.typeParameters.extra?.trailingComma
        ) {
          const parameter = expr.typeParameters.params[0];
          if (!parameter.constraint && !parameter.default) {
            // A bare `<T>` is ambiguous with a JSX opening tag.
            this.raise(
              TSErrors.SingleTypeParameterWithoutTrailingComma,
              this.optionFlags & OptionFlags.Locations
                ? createPositionWithColumnOffset(parameter.loc!.end, 1)
                : parameter,
              {
                typeParameterName: parameter.name.name,
              },
            );
          }
        }

        return expr;
      }, state);

      /*:: invariant(arrow.node != null) */
      if (
        jsx &&
        arrow.node &&
        arrow.error &&
        !(this.optionFlags & OptionFlags.ErrorRecovery)
      ) {
        // The arrow function kept errors deferred by tsParseWithDeferredArrowErrors.
        // Without JSX, tsParseMaybeArrowWithRestrictedReturnType reports them once
        // it knows whether the arrow function is kept. With JSX, the type
        // parameters are unambiguous and it's always kept.
        throw arrow.error;
      }
      if (
        arrow.error &&
        this.tsShouldKeepArrowErrorAt(arrow.error, state.start)
      ) {
        if (!arrow.node) throw arrow.error;
        this.state = arrow.failState!;
        if (typeParameters) this.reportReservedArrowTypeParam(typeParameters);
        return arrow.node;
      }
      if (!arrow.error && !arrow.aborted) {
        // This error is reported outside of the this.tryParse call so that
        // in case of <T>(x) => 2, we don't consider <T>(x) as a type assertion
        // because of this error.
        if (typeParameters) this.reportReservedArrowTypeParam(typeParameters);
        return arrow.node;
      }

      if (!jsx) {
        // Try parsing a type cast instead of an arrow function.
        // This will never happen outside of JSX.
        // (Because in JSX the '<' should be a jsxTagStart and not a relational.
        assert(!this.hasPlugin("jsx"));

        // This will start with a type assertion (via parseMaybeUnary).
        // But don't directly call `this.tsParseTypeAssertion` because we want to handle any binary after it.
        typeCast = this.tryParse(
          () => super.parseMaybeAssign(refExpressionErrors, isParenItem),
          state,
        );
        /*:: invariant(!typeCast.aborted) */
        /*:: invariant(typeCast.node != null) */
        if (!typeCast.error) return typeCast.node!;
      }

      if (jsx?.node) {
        /*:: invariant(jsx.failState) */
        this.state = jsx.failState;
        return jsx.node;
      }

      if (arrow.node) {
        /*:: invariant(arrow.failState) */
        this.state = arrow.failState;
        if (typeParameters) this.reportReservedArrowTypeParam(typeParameters);
        return arrow.node;
      }

      if (typeCast?.node) {
        /*:: invariant(typeCast.failState) */
        this.state = typeCast.failState;
        return typeCast.node;
      }

      // eslint-disable-next-line @typescript-eslint/only-throw-error
      throw jsx?.error || arrow.error || typeCast?.error;
    }

    reportReservedArrowTypeParam(node: N.TSTypeParameterDeclaration) {
      if (
        node.params.length === 1 &&
        !node.params[0].constraint &&
        !node.extra?.trailingComma &&
        this.getPluginOption("typescript", "disallowAmbiguousJSXLike")
      ) {
        this.raise(TSErrors.ReservedArrowTypeParam, node);
      }
    }

    // Handle type assertions
    parseMaybeUnary(
      refExpressionErrors?: ExpressionErrors | null,
      sawUnary?: boolean,
    ): N.Expression {
      if (!this.hasPlugin("jsx") && this.match(tt.lt)) {
        return this.tsParseTypeAssertion();
      }
      return super.parseMaybeUnary(refExpressionErrors, sawUnary);
    }

    parseArrow(
      node: Undone<N.ArrowFunctionExpression>,
    ): Undone<N.ArrowFunctionExpression> | null | undefined {
      if (this.match(tt.colon)) {
        const startPos = this.offsetToSourcePos(node.start!);
        if (this.noArrowAt.has(startPos)) return;

        // This is different from how the TS parser does it.
        // TS uses lookahead. The Babel Parser parses it as a parenthesized expression and converts.

        const returnTypeStart = this.sourceToOffsetPos(this.state.start);
        const result = this.tryParse(abort => {
          const returnType = this.tsParseTypeOrTypePredicateAnnotation(
            tt.colon,
          );
          if (this.canInsertSemicolon() || !this.match(tt.arrow)) abort();
          return returnType;
        });

        if (result.aborted) return;

        if (!result.thrown) {
          if (result.error) this.state = result.failState;
          // @ts-expect-error refine typings
          node.returnType = result.node;
          if (this.tsIsArrowReturnTypeRestrictedAt(startPos)) {
            this.tsArrowReturnTypeAt.set(startPos, returnTypeStart);
          }
        }
      }

      return super.parseArrow(node);
    }

    // Allow type annotations inside of a parameter list.
    parseFunctionParamType<T extends N.Pattern | N.Identifier | N.RestElement>(
      param: T,
    ): T {
      if (this.eat(tt.question)) {
        (param as N.Identifier).optional = true;
      }
      const type = this.tsTryParseTypeAnnotation();
      // @ts-expect-error typeAnnotation is not defined on VoidPattern
      if (type) param.typeAnnotation = type;
      this.resetEndLocation(param);

      return param;
    }

    isAssignable(node: N.Node, isBinding?: boolean): boolean {
      switch (node.type) {
        case "TSTypeCastExpression":
          return this.isAssignable(node.expression, isBinding);
        case "TSParameterProperty":
          return true;
        default:
          return super.isAssignable(node, isBinding);
      }
    }

    toAssignable(node: N.Node, isLHS: boolean = false): void {
      if (tsIsTypeCast(node)) {
        if (isLHS) {
          this.expressionScope.recordArrowParameterBindingError(
            TSErrors.UnexpectedTypeCastInParameter,
            node,
          );
        } else {
          this.raiseOnce(TSErrors.UnexpectedTypeCastInParameter, node);
        }
        this.toAssignable(node.expression, isLHS);
        return;
      }
      switch (node.type) {
        case "ParenthesizedExpression":
          this.toAssignableParenthesizedExpression(node, isLHS);
          break;
        case "AssignmentExpression":
          // @ts-expect-error the left of AssignmentExpression must not be a TSTypeCastExpression
          // here we convert it to type annotation
          if (!isLHS && node.left.type === "TSTypeCastExpression") {
            node.left = this.typeCastToParameter(node.left) as N.Assignable;
          }
        /* fall through */
        default:
          super.toAssignable(node, isLHS);
      }
    }

    toAssignableParenthesizedExpression(
      node: N.ParenthesizedExpression,
      isLHS: boolean,
    ): void {
      if (
        tsIsTypeCast(node.expression) ||
        node.expression.type === "ParenthesizedExpression"
      ) {
        this.toAssignable(node.expression, isLHS);
      } else {
        super.toAssignable(node, isLHS);
      }
    }

    checkToRestConversion(node: N.Node, allowPattern: boolean): void {
      if (tsIsTypeCast(node)) {
        this.checkToRestConversion(node.expression, false);
      } else {
        super.checkToRestConversion(node, allowPattern);
      }
    }

    isValidLVal(
      type:
        | "TSTypeCastExpression"
        | "TSParameterProperty"
        | "TSNonNullExpression"
        | "TSInstantiationExpression"
        | "TSAsExpression"
        | "TSSatisfiesExpression"
        | "TSTypeAssertion",
      disallowCallExpression: boolean,
      isUnparenthesizedInAssign: boolean,
      binding: BindingFlag,
    ) {
      switch (type) {
        // Allow "typecasts" to appear on the left of assignment expressions,
        // because it may be in an arrow function.
        // e.g. `const f = (foo: number = 0) => foo;`
        case "TSTypeCastExpression":
          return true;
        case "TSParameterProperty":
          return "parameter";
        case "TSNonNullExpression":
          return "expression";
        case "TSAsExpression":
        case "TSSatisfiesExpression":
        case "TSTypeAssertion":
          return (
            (binding !== BindingFlag.TYPE_NONE || !isUnparenthesizedInAssign) &&
            (["expression", true] as [string, boolean])
          );
        default:
          return super.isValidLVal(
            type,
            disallowCallExpression,
            isUnparenthesizedInAssign,
            binding,
          );
      }
    }

    parseBindingAtom() {
      if (this.state.type === tt._this) {
        return this.parseIdentifier(/* liberal */ true);
      }
      return super.parseBindingAtom();
    }

    parseMaybeDecoratorArguments(
      expr: N.Expression,
      startLoc: Position,
    ): N.Expression {
      // handles `@f<<T>`
      if (this.match(tt.lt) || this.match(tt.bitShiftL)) {
        const typeArguments = this.tsParseTypeArgumentsInExpression();

        if (this.match(tt.parenL)) {
          const call = super.parseMaybeDecoratorArguments(
            expr,
            startLoc,
          ) as N.CallExpression;

          call.typeArguments = typeArguments;

          return call;
        }

        this.unexpected(null, tt.parenL);
      }

      return super.parseMaybeDecoratorArguments(expr, startLoc);
    }

    checkCommaAfterRest(
      close: (typeof charCodes)[keyof typeof charCodes],
    ): boolean {
      if (
        this.state.isAmbientContext &&
        this.match(tt.comma) &&
        this.lookaheadCharCode() === close
      ) {
        this.next();
        return false;
      }
      return super.checkCommaAfterRest(close);
    }

    // === === === === === === === === === === === === === === === ===
    // Note: All below methods are duplicates of something in flow.js.
    // Not sure what the best way to combine these is.
    // === === === === === === === === === === === === === === === ===

    isClassMethod(): boolean {
      return this.match(tt.lt) || super.isClassMethod();
    }

    isClassProperty(): boolean {
      return (
        this.match(tt.bang) || this.match(tt.colon) || super.isClassProperty()
      );
    }

    parseMaybeDefault<P extends N.Pattern | N.Identifier>(
      startLoc?: Position | null,
      left?: P | null,
    ): P | N.AssignmentPattern {
      const node = super.parseMaybeDefault(startLoc, left);

      if (
        node.type === "AssignmentPattern" &&
        node.typeAnnotation &&
        node.right.start! < node.typeAnnotation.start!
      ) {
        this.raise(TSErrors.TypeAnnotationAfterAssign, node.typeAnnotation);
      }

      return node;
    }

    // ensure that inside types, we bypass the jsx parser plugin
    getTokenFromCode(code: number): void {
      if (this.state.inType) {
        if (code === charCodes.greaterThan) {
          this.finishOp(tt.gt, 1);
          return;
        }
        if (code === charCodes.lessThan) {
          this.finishOp(tt.lt, 1);
          return;
        }
      }
      super.getTokenFromCode(code);
    }

    // used after we have finished parsing types
    reScan_lt_gt() {
      const { type } = this.state;
      if (type === tt.lt) {
        this.state.pos -= 1;
        this.readToken_lt();
      } else if (type === tt.gt) {
        this.state.pos -= 1;
        this.readToken_gt();
      }
    }

    reScan_lt() {
      const { type } = this.state;
      if (type === tt.bitShiftL) {
        this.state.pos -= 2;
        this.finishOp(tt.lt, 1);
        return tt.lt;
      }
      return type;
    }

    toAssignableListItem(
      exprList: (
        N.Expression | N.SpreadElement | N.RestElement | N.TSTypeCastExpression
      )[],
      index: number,
      isLHS: boolean,
    ): void {
      const node = exprList[index];
      if (node.type === "TSTypeCastExpression") {
        exprList[index] = this.typeCastToParameter(node);
      }
      super.toAssignableListItem(exprList, index, isLHS);
    }

    typeCastToParameter(node: N.TSTypeCastExpression): N.Expression {
      (node.expression as N.Identifier).typeAnnotation = node.typeAnnotation;

      this.resetEndLocationFromNode(node.expression, node.typeAnnotation);

      return node.expression;
    }

    shouldParseArrow(params: N.Node[]) {
      if (this.match(tt.colon)) {
        return params.every(expr => this.isAssignable(expr, true));
      }
      return super.shouldParseArrow(params);
    }

    parseAsyncArrowHead(
      startLoc: Position,
    ): Undone<N.ArrowFunctionExpression> | undefined {
      if (!this.match(tt.colon)) return super.parseAsyncArrowHead(startLoc);

      // The colon may be a conditional or switch-case separator. Keep a
      // successful parse instead of parsing the return type a second time.
      const returnTypeStart = this.sourceToOffsetPos(this.state.start);
      const result = this.tryParse<N.TSTypeAnnotation>(abort => {
        const returnType = this.tsParseTypeAnnotation();
        if (!this.match(tt.arrow)) abort();
        return returnType;
      });
      if (result.aborted || result.thrown) return undefined;
      if (result.error) this.state = result.failState!;
      const startPos = this.offsetToSourcePos(startLoc.index);
      if (this.tsIsArrowReturnTypeRestrictedAt(startPos)) {
        this.tsArrowReturnTypeAt.set(startPos, returnTypeStart);
      }
      const node = this.startNodeAt<N.ArrowFunctionExpression>(startLoc);
      node.returnType = result.node!;
      return node;
    }

    atPossibleAsyncArrow(base: N.Expression | N.Super | N.Import): boolean {
      // Only async-arrow candidates need the noArrowAt lookup.
      return (
        super.atPossibleAsyncArrow(base) &&
        !this.noArrowAt.has(this.offsetToSourcePos(base.start!))
      );
    }

    parseMaybeConditional(refExpressionErrors: ExpressionErrors): N.Expression {
      if (!this.tsIsArrowReturnTypeRestrictedAt(this.state.start)) {
        return super.parseMaybeConditional(refExpressionErrors);
      }
      const allowsReturnType = this.state.tsArrowReturnTypeAllowed;
      const expr = super.parseMaybeConditional(refExpressionErrors);
      if (tokenIsAssignment(this.state.type)) {
        // The right-hand side inherits the restriction; parseMaybeAssign
        // restores the previous values after the assignment is parsed.
        this.tsRestrictArrowReturnTypeAt(
          this.nextTokenStart(),
          allowsReturnType,
        );
      }
      return expr;
    }

    parseArrowExpression(
      node: Undone<N.ArrowFunctionExpression>,
      params: Parameters<Parser["parseArrowExpression"]>[1],
      isAsync: boolean,
      trailingCommaLoc?: Position | null,
    ): N.ArrowFunctionExpression {
      const startPos = this.offsetToSourcePos(node.start!);
      if (this.tsIsArrowReturnTypeRestrictedAt(startPos)) {
        // The body of an arrow function inherits the restriction:
        //   a ? b => (c) : d => e
        // Unambiguous parameters allow a return type in it:
        //   a ? (b: T) => (c): d => e : f
        const genericParams = this.state.tsGenericArrowParams;
        const parse = () =>
          super.parseArrowExpression(node, params, isAsync, trailingCommaLoc);
        return this.tsParseWithRestrictedArrowReturnType(
          genericParams && node.returnType
            ? () => this.tsParseWithDeferredArrowErrors(parse)
            : parse,
          this.state.tsArrowReturnTypeAllowed ||
            (!genericParams && tsHasUnambiguousArrowParams(params)),
        );
      }
      return super.parseArrowExpression(
        node,
        params,
        isAsync,
        trailingCommaLoc,
      );
    }

    canHaveLeadingDecorator() {
      // Avoid unnecessary lookahead in checking for abstract class unless needed!
      return super.canHaveLeadingDecorator() || this.isAbstractClass();
    }

    jsxParseOpeningElementAfterName(
      node: N.JSXOpeningElement,
    ): N.JSXOpeningElement {
      // handles `<Component<<T>`
      if (this.match(tt.lt) || this.match(tt.bitShiftL)) {
        const typeArguments = this.tsTryParseAndCatch(() =>
          this.tsParseTypeArgumentsInExpression(),
        );
        if (typeArguments) {
          node.typeArguments = typeArguments;
        }
      }
      return super.jsxParseOpeningElementAfterName(node);
    }

    getGetterSetterExpectedParamCount(
      method: Undone<N.ObjectMethod | N.ClassMethod>,
    ): number {
      const baseCount = super.getGetterSetterExpectedParamCount(method);
      const params = this.getObjectOrClassMethodParams(method);
      const firstParam = params[0];
      const hasContextParam = firstParam && this.isThisParam(firstParam);

      return hasContextParam ? baseCount + 1 : baseCount;
    }

    parseCatchClauseParam() {
      const param = super.parseCatchClauseParam();
      const type = this.tsTryParseTypeAnnotation();

      if (type) {
        param.typeAnnotation = type;
        this.resetEndLocation(param);
      }

      return param;
    }

    tsInAmbientContext<T>(cb: () => T): T {
      const { isAmbientContext: oldIsAmbientContext, strict: oldStrict } =
        this.state;
      this.state.isAmbientContext = true;
      this.state.strict = false;
      try {
        return cb();
      } finally {
        this.state.isAmbientContext = oldIsAmbientContext;
        this.state.strict = oldStrict;
      }
    }

    parseClass<T extends N.Class>(
      node: Undone<T>,
      isStatement: boolean,
      optionalId?: boolean,
    ): T {
      const oldInAbstractClass = this.state.inAbstractClass;
      this.state.inAbstractClass = !!(node as any).abstract;
      this.tsClassDepth++;
      try {
        return super.parseClass(node, isStatement, optionalId);
      } finally {
        this.tsClassDepth--;
        this.state.inAbstractClass = oldInAbstractClass;
      }
    }

    parseStructDeclaration(
      node: Undone<N.StructDeclaration>,
      optionalId?: boolean | null,
    ): N.StructDeclaration {
      this.tsClassDepth++;
      try {
        return super.parseStructDeclaration(node, optionalId);
      } finally {
        this.tsClassDepth--;
      }
    }

    tsParseAbstractDeclaration(
      node: any,
      decorators: N.Decorator[] | null,
    ): N.ClassDeclaration | N.TSInterfaceDeclaration | null {
      if (this.match(tt._class)) {
        node.abstract = true;
        return this.maybeTakeDecorators(
          decorators,
          this.parseClass<N.ClassDeclaration>(
            node as N.ClassDeclaration,
            /* isStatement */ true,
            /* optionalId */ false,
          ),
        );
      } else if (this.isContextual(tt._interface)) {
        // for invalid abstract interface

        // To avoid
        //   abstract interface
        //   Foo {}
        if (!this.hasFollowingLineBreak()) {
          node.abstract = true;
          this.raise(TSErrors.NonClassMethodPropertyHasAbstractModifier, node);
          return this.tsParseInterfaceDeclaration(
            node as N.TSInterfaceDeclaration,
          );
        } else {
          return null;
        }
      }
      throw this.unexpected(null, tt._class);
    }

    parseMethod<
      T extends N.ObjectMethod | N.ClassMethod | N.ClassPrivateMethod,
    >(
      node: Undone<T>,
      isGenerator: boolean,
      isAsync: boolean,
      isConstructor: boolean,
      allowDirectSuper: boolean,
      type: T["type"],
      inClassScope?: boolean,
    ) {
      const method = super.parseMethod<T>(
        node,
        isGenerator,
        isAsync,
        isConstructor,
        allowDirectSuper,
        type,
        inClassScope,
      );
      // @ts-expect-error todo(flow->ts) property not defined for all types in union
      if (method.abstract || method.type === "TSAbstractMethodDefinition") {
        const hasEstreePlugin = this.hasPlugin("estree");
        const methodFn = hasEstreePlugin
          ? // @ts-expect-error estree typings
            method.value
          : method;
        if (methodFn.body) {
          const { key } = method;
          this.raise(TSErrors.AbstractMethodHasImplementation, method, {
            methodName:
              key.type === "Identifier" && !method.computed
                ? key.name
                : `[${this.input.slice(this.offsetToSourcePos(key.start!), this.offsetToSourcePos(key.end!))}]`,
          });
        }
      }
      return method;
    }

    tsParseTypeParameterName() {
      return this.parseIdentifier();
    }

    shouldParseAsAmbientContext(): boolean {
      return !!this.getPluginOption("typescript", "dts");
    }

    parse() {
      if (this.shouldParseAsAmbientContext()) {
        this.state.isAmbientContext = true;
      }
      return super.parse();
    }

    getExpression() {
      if (this.shouldParseAsAmbientContext()) {
        this.state.isAmbientContext = true;
      }
      return super.getExpression();
    }

    parseExportSpecifier(
      node: Undone<N.ExportSpecifier>,
      isString: boolean,
      isInTypeExport: boolean,
      isMaybeTypeOnly: boolean,
    ) {
      if (!isString && isMaybeTypeOnly) {
        this.parseTypeOnlyExportSpecifier(node, isInTypeExport);
        return this.finishNode<N.ExportSpecifier>(node, "ExportSpecifier");
      }
      node.exportKind = "value";
      return super.parseExportSpecifier(
        node,
        isString,
        isInTypeExport,
        isMaybeTypeOnly,
      );
    }

    parseImportSpecifier(
      specifier: Undone<N.ImportSpecifier>,
      importedIsString: boolean,
      isInTypeOnlyImport: boolean,
      isMaybeTypeOnly: boolean,
    ): N.ImportSpecifier {
      if (!importedIsString && isMaybeTypeOnly) {
        this.parseTypeOnlyImportSpecifier(specifier);
        return this.finishNode<N.ImportSpecifier>(specifier, "ImportSpecifier");
      }
      specifier.importKind = "value";
      return super.parseImportSpecifier(
        specifier,
        importedIsString,
        isInTypeOnlyImport,
        isMaybeTypeOnly,
      );
    }

    checkImportSpecifier(
      specifier: N.ImportSpecifier,
      isInTypeOnlyImport: boolean,
    ): void {
      const hasTypeSpecifier = specifier.importKind === "type";
      if (hasTypeSpecifier && isInTypeOnlyImport) {
        this.raise(TSErrors.TypeModifierIsUsedInTypeImports, specifier);
      }
      super.checkImportSpecifier(
        specifier,
        isInTypeOnlyImport,
        hasTypeSpecifier || isInTypeOnlyImport
          ? BindingFlag.TYPE_TS_TYPE_IMPORT
          : BindingFlag.TYPE_TS_VALUE_IMPORT,
      );
    }

    parseTypeOnlyImportSpecifier(node: Undone<N.ImportSpecifier>) {
      let leftOfAs = node.imported;

      let hasTypeSpecifier = false;

      // https://github.com/microsoft/TypeScript/blob/fc4f9d83d5939047aa6bb2a43965c6e9bbfbc35b/src/compiler/parser.ts#L7411-L7456
      // import { type } from "mod";          - hasTypeSpecifier: false, leftOfAs: type
      // import { type as } from "mod";       - hasTypeSpecifier: true,  leftOfAs: as
      // import { type as as } from "mod";    - hasTypeSpecifier: false, leftOfAs: type, rightOfAs: as
      // import { type as as as } from "mod"; - hasTypeSpecifier: true,  leftOfAs: as,   rightOfAs: as
      if (this.isContextual(tt._as)) {
        // { type as ...? }
        const firstAs = this.parseIdentifier();
        if (this.isContextual(tt._as)) {
          // { type as as ...? }
          const secondAs = this.parseIdentifier();
          if (tokenIsKeywordOrIdentifier(this.state.type)) {
            // { type as as something }
            hasTypeSpecifier = true;
            leftOfAs = firstAs;
            node.local = this.parseIdentifier();
          } else {
            // { type as as }
            node.local = secondAs;
          }
        } else if (tokenIsKeywordOrIdentifier(this.state.type)) {
          // { type as something }
          node.local = this.parseIdentifier();
        } else {
          // { type as }
          hasTypeSpecifier = true;
          leftOfAs = firstAs;
        }
      } else if (this.tsIsStartOfModuleExportName()) {
        // { type something ...? }
        hasTypeSpecifier = true;
        leftOfAs = this.parseModuleExportName();
      }

      node.imported = leftOfAs;

      node.importKind = hasTypeSpecifier ? "type" : "value";

      node.local ??= this.eatContextual(tt._as)
        ? this.parseIdentifier()
        : this.cloneIdentifier(node.imported as N.Identifier);
    }

    parseTypeOnlyExportSpecifier(
      node: Undone<N.ExportSpecifier>,
      isInTypeOnly: boolean,
    ): void {
      const local = node.local;

      let hasTypeSpecifier = false;

      // https://github.com/microsoft/TypeScript/blob/fc4f9d83d5939047aa6bb2a43965c6e9bbfbc35b/src/compiler/parser.ts#L7411-L7456
      // import { type } from "mod";          - hasTypeSpecifier: false, leftOfAs: type
      // import { type as } from "mod";       - hasTypeSpecifier: true,  leftOfAs: as
      // import { type as as } from "mod";    - hasTypeSpecifier: false, leftOfAs: type, rightOfAs: as
      // import { type as as as } from "mod"; - hasTypeSpecifier: true,  leftOfAs: as,   rightOfAs: as
      if (this.isContextual(tt._as)) {
        // { type as ...? }
        const firstAs = this.parseIdentifier();
        if (this.isContextual(tt._as)) {
          // { type as as ...? }
          const secondAs = this.parseIdentifier();
          if (this.tsIsStartOfModuleExportName()) {
            // { type as as something }
            hasTypeSpecifier = true;
            node.local = firstAs;
            node.exported = this.parseModuleExportName();
          } else {
            // { type as as }
            node.exported = secondAs;
          }
        } else if (this.tsIsStartOfModuleExportName()) {
          // { type as something }
          node.exported = this.parseModuleExportName();
        } else {
          // { type as }
          hasTypeSpecifier = true;
          node.local = firstAs;
        }
      } else if (this.tsIsStartOfModuleExportName()) {
        // { type something ...? }
        hasTypeSpecifier = true;
        node.local = this.parseModuleExportName();
      }
      if (hasTypeSpecifier && isInTypeOnly) {
        this.raise(TSErrors.TypeModifierIsUsedInTypeExports, local);
      }

      node.exportKind = hasTypeSpecifier ? "type" : "value";

      node.exported ??= this.eatContextual(tt._as)
        ? this.parseModuleExportName()
        : this.isStringModuleExportName(node.local)
          ? this.cloneStringLiteral(node.local)
          : this.cloneIdentifier(node.local);
    }

    tsIsStartOfModuleExportName() {
      return (
        tokenIsKeywordOrIdentifier(this.state.type) || this.match(tt.string)
      );
    }

    /**
     * This hook is defined in the ESTree plugin.
     * The TS-ESLint always define optional AST properties, here we provide the
     * default value for such properties immediately after `finishNode` was invoked.
     *
     * @param node The AST node finished by finishNode
     * @returns
     */
    fillOptionalPropertiesForTSESLint(node: N.Node): void {
      switch (node.type) {
        case "ImportDeclaration":
          node.phase ??= null;
          return;
        case "ExpressionStatement":
          // @ts-expect-error TS-ESTree AST shape
          node.directive ??= undefined;
          return;
        case "RestElement":
          // @ts-expect-error TS-ESTree AST shape
          node.value = undefined;
        /* fallthrough */
        case "Identifier":
        case "ArrayPattern":
        case "AssignmentPattern":
        case "ObjectPattern":
          node.decorators ??= [];
          node.optional ??= false;
          node.typeAnnotation ??= undefined;
          return;
        case "TSParameterProperty":
          node.accessibility ??= undefined;
          node.decorators ??= [];
          node.override ??= false;
          node.readonly ??= false;
          // @ts-expect-error TS-ESTree AST shape
          node.static ??= false;
          return;
        case "TSEmptyBodyFunctionExpression":
          node.body = null;
        /* fallthrough */
        case "TSDeclareFunction":
        case "FunctionDeclaration":
        case "FunctionExpression":
        case "ClassMethod":
        case "ClassPrivateMethod":
          // @ts-expect-error TS-ESTree AST shape
          node.declare ??= false;
          node.returnType ??= undefined;
          node.typeParameters ??= undefined;
          return;
        case "Property":
          node.optional ??= false;
          return;
        case "TSMethodSignature":
        case "TSPropertySignature":
          node.optional ??= false;
        /* fallthrough */
        case "TSIndexSignature":
          // @ts-expect-error TS-ESTree AST shape
          node.accessibility ??= undefined;
          // @ts-expect-error TS-ESTree AST shape
          node.readonly ??= false;
          // @ts-expect-error TS-ESTree AST shape
          node.static ??= false;
          return;
        case "TSAbstractPropertyDefinition":
        case "PropertyDefinition":
        case "TSAbstractAccessorProperty":
        case "AccessorProperty":
          node.declare ??= false;
          node.definite ??= false;
          node.readonly ??= false;
          node.typeAnnotation ??= undefined;
        /* fallthrough */
        case "TSAbstractMethodDefinition":
        case "MethodDefinition":
          node.accessibility ??= undefined;
          node.decorators ??= [];
          node.override ??= false;
          node.optional ??= false;
          return;
        case "ClassExpression":
          node.id ??= null;
        /* fallthrough */
        case "ClassDeclaration":
          // @ts-expect-error TS-ESTree AST shape
          node.abstract ??= false;
          // @ts-expect-error TS-ESTree AST shape
          node.declare ??= false;
          node.decorators ??= [];
          node.implements ??= [];
          node.superTypeArguments ??= undefined;
          node.typeParameters ??= undefined;
          return;
        case "TSTypeAliasDeclaration":
        case "VariableDeclaration":
          node.declare ??= false;
          return;
        case "VariableDeclarator":
          node.definite ??= false;
          return;
        case "TSEnumDeclaration":
          node.const ??= false;
          node.declare ??= false;
          return;
        case "TSEnumMember":
          // @ts-expect-error TS-ESTree AST shape
          node.computed ??= false;
          return;
        case "TSImportType":
          node.qualifier ??= null;
          node.options ??= null;

          node.typeArguments ??= null;

          return;
        case "TSInterfaceDeclaration":
          node.declare ??= false;
          node.extends ??= [];
          return;
        case "TSMappedType":
          node.optional ??= false;
          node.readonly ??= undefined;
          return;
        case "TSModuleDeclaration":
          node.declare ??= false;
          // @ts-expect-error TS-ESTree AST shape
          node.global ??= node.kind === "global";
          return;
        case "TSTypeParameter":
          node.const ??= false;
          node.in ??= false;
          node.out ??= false;
          return;
      }
    }

    chStartsBindingIdentifierAndNotRelationalOperator(ch: number, pos: number) {
      if (isIdentifierStart(ch)) {
        keywordAndTSRelationalOperator.lastIndex = pos;
        if (keywordAndTSRelationalOperator.test(this.input)) {
          // We have seen as/in/instanceof/satisfies so far, now check if the identifier
          // ends here
          const endCh = this.codePointAtPos(
            keywordAndTSRelationalOperator.lastIndex,
          );
          if (!isIdentifierChar(endCh) && endCh !== charCodes.backslash) {
            return false;
          }
        }
        return true;
      } else if (ch === charCodes.backslash) {
        return true;
      } else {
        return false;
      }
    }

    nextTokenIsIdentifierAndNotTSRelationalOperatorOnSameLine(): boolean {
      const next = this.nextTokenInLineStart();
      const nextCh = this.codePointAtPos(next);
      return this.chStartsBindingIdentifierAndNotRelationalOperator(
        nextCh,
        next,
      );
    }

    nextTokenIsStringLiteralOnSameLine(): boolean {
      const next = this.nextTokenInLineStart();
      const nextCh = this.codePointAtPos(next);
      return (
        nextCh === charCodes.quotationMark || nextCh === charCodes.apostrophe
      );
    }
  };
}

function isPossiblyLiteralEnum(
  expression: N.Expression | N.ESTreeExpression,
): boolean {
  if (expression.type !== "MemberExpression") return false;

  const { computed, property } = expression;

  if (
    computed &&
    property.type !== "StringLiteral" &&
    (property.type !== "TemplateLiteral" || property.expressions.length > 0)
  ) {
    return false;
  }

  return isUncomputedMemberExpressionChain(expression.object);
}

// If a const declaration has no type annotation and is initialized to
// a string literal, numeric literal, or enum reference, then it is
// allowed. In an ideal world, we'd check whether init was *actually* an
// enum reference, but we allow anything that "could be" a literal enum
// in `isPossiblyLiteralEnum` since we don't have all the information
// that the typescript compiler has.
function isValidAmbientConstInitializer(
  expression: N.Expression | N.ESTreeExpression,
  estree: boolean,
): boolean {
  const { type } = expression;
  if (expression.extra?.parenthesized) {
    return false;
  }
  if (estree) {
    if (type === "Literal") {
      const { value } = expression;
      if (typeof value === "string" || typeof value === "boolean") {
        return true;
      }
    }
  } else {
    if (type === "StringLiteral" || type === "BooleanLiteral") {
      return true;
    }
  }
  if (isNumber(expression, estree) || isNegativeNumber(expression, estree)) {
    return true;
  }
  if (type === "TemplateLiteral" && expression.expressions.length === 0) {
    return true;
  }
  if (isPossiblyLiteralEnum(expression)) {
    return true;
  }
  return false;
}

function isNumber(
  expression: N.Expression | N.ESTreeExpression,
  estree: boolean,
): boolean {
  if (estree) {
    return (
      expression.type === "Literal" &&
      (typeof expression.value === "number" || "bigint" in expression)
    );
  }
  return (
    expression.type === "NumericLiteral" || expression.type === "BigIntLiteral"
  );
}

function isNegativeNumber(
  expression: N.Expression | N.ESTreeExpression,
  estree: boolean,
): boolean {
  if (expression.type === "UnaryExpression") {
    const { operator, argument } = expression;
    if (operator === "-" && isNumber(argument, estree)) {
      return true;
    }
  }
  return false;
}

function isUncomputedMemberExpressionChain(
  expression: N.Expression | N.Super | N.Import,
): boolean {
  if (expression.type === "Identifier") return true;
  if (expression.type !== "MemberExpression" || expression.computed) {
    return false;
  }

  return isUncomputedMemberExpressionChain(expression.object);
}

function buildModifiersMap(allowed: TsModifier[], disallow: TsModifier[] = []) {
  const map = new Map<TsModifier, boolean>();
  for (const modifier of allowed) {
    map.set(modifier, true);
  }
  for (const modifier of disallow) {
    map.set(modifier, false);
  }
  return map;
}
