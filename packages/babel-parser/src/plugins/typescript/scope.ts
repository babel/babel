import ScopeHandler, { NameType, Scope } from "../../util/scope.ts";
import { BindingFlag, ScopeFlag } from "../../util/scopeflags.ts";
import type * as N from "../../types.ts";
import { Errors } from "../../parse-error.ts";

const enum TsNameType {
  Types = 1 << 0,
  // enums (which are also in .types)
  Enums = 1 << 1,
  // const enums (which are also in .enums and .types)
  ConstEnums = 1 << 2,
  // classes (which are also in .lexical) and interface (which are also in .types)
  Classes = 1 << 3,
  // namespaces and ambient functions (or classes) are too difficult to track,
  // especially without type analysis.
  // We need to track them anyway, to avoid "X is not defined" errors
  // when exporting them.
  ExportOnlyBindings = 1 << 4,
  Imports = 1 << 5,
  // Global augmentations in a file share their exported import aliases.
  // A module-level import may have the same name.
  ExportedGlobalImports = 1 << 6,
}

class TypeScriptScope extends Scope {
  tsNames = new Map<string, TsNameType>();
  declare deferredExports?: N.Identifier[];
}

// See https://github.com/babel/babel/pull/9766#discussion_r268920730 for an
// explanation of how typescript handles scope.

export default class TypeScriptScopeHandler extends ScopeHandler<TypeScriptScope> {
  get inTSNamespace() {
    return (this.currentScope().flags & ScopeFlag.TS_NAMESPACE) > 0;
  }

  currentScope(): TypeScriptScope {
    const scope = super.currentScope();
    // Non-import declarations in a global augmentation use its parent scope.
    return scope.flags & ScopeFlag.TS_GLOBAL
      ? this.scopeStack[this.scopeStack.length - 2]
      : scope;
  }

  createScope(flags: ScopeFlag): TypeScriptScope {
    return new TypeScriptScope(flags);
  }

  declareName(name: string, bindingType: BindingFlag, loc: number) {
    if (bindingType & BindingFlag.FLAG_TS_IMPORT) {
      let targetScope = super.currentScope();
      let importFlag = TsNameType.Imports;
      if (
        targetScope.flags & ScopeFlag.TS_GLOBAL &&
        bindingType & BindingFlag.FLAG_TS_EXPORT_ONLY
      ) {
        targetScope = this.scopeStack[0];
        importFlag = TsNameType.ExportedGlobalImports;
      }
      const type = targetScope.tsNames.get(name) || 0;
      if (type & importFlag) {
        this.parser.raise(Errors.VarRedeclaration, loc, {
          identifierName: name,
        });
      }
      targetScope.tsNames.set(name, type | importFlag);
      this.maybeExportDefined(targetScope, name);
      return;
    }

    const scope = this.currentScope();
    let type = scope.tsNames.get(name) || 0;

    if (bindingType & BindingFlag.FLAG_TS_EXPORT_ONLY) {
      this.maybeExportDefined(scope, name);
      scope.tsNames.set(name, type | TsNameType.ExportOnlyBindings);
      return;
    }

    super.declareName(name, bindingType, loc);

    if (bindingType & BindingFlag.KIND_TYPE) {
      if (!(bindingType & BindingFlag.KIND_VALUE)) {
        // "Value" bindings have already been registered by the superclass.
        this.checkRedeclarationInScope(scope, name, bindingType, loc);
        this.maybeExportDefined(scope, name);
      }
      type = type | TsNameType.Types;
    }
    if (bindingType & BindingFlag.FLAG_TS_ENUM) {
      type = type | TsNameType.Enums;
    }
    if (bindingType & BindingFlag.FLAG_TS_CONST_ENUM) {
      type = type | TsNameType.ConstEnums;
    }
    if (bindingType & BindingFlag.FLAG_CLASS) {
      type = type | TsNameType.Classes;
    }
    if (type) scope.tsNames.set(name, type);
  }

  isRedeclaredInScope(
    scope: TypeScriptScope,
    name: string,
    bindingType: BindingFlag,
  ): boolean {
    const type = scope.tsNames.get(name)!;
    if ((type & TsNameType.Enums) > 0) {
      if (bindingType & BindingFlag.FLAG_TS_ENUM) {
        // Enums can be merged with other enums if they are both
        //  const or both non-const.
        const isConst = (bindingType & BindingFlag.FLAG_TS_CONST_ENUM) > 0;
        const wasConst = (type & TsNameType.ConstEnums) > 0;
        return isConst !== wasConst;
      }
      return true;
    }
    if (
      bindingType & BindingFlag.FLAG_CLASS &&
      (type & TsNameType.Classes) > 0
    ) {
      if (scope.names.get(name)! & NameType.Lexical) {
        // Classes can be merged with interfaces
        return !!(bindingType & BindingFlag.KIND_VALUE);
      } else {
        // Interface can be merged with other classes or interfaces
        return false;
      }
    }
    if (bindingType & BindingFlag.KIND_TYPE && (type & TsNameType.Types) > 0) {
      return true;
    }

    return super.isRedeclaredInScope(scope, name, bindingType);
  }

  checkLocalExport(id: N.Identifier) {
    const { name } = id;

    const len = this.scopeStack.length;
    for (let i = len - 1; i >= 0; i--) {
      const scope = this.scopeStack[i];
      if (scope.tsNames.has(name)) return;
      if (
        scope.flags &
        (ScopeFlag.TS_MODULE | ScopeFlag.TS_NAMESPACE | ScopeFlag.TS_GLOBAL)
      ) {
        (scope.deferredExports ??= []).push(id);
        return;
      }
    }

    super.checkLocalExport(id);
  }
}
