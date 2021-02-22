import { types as t } from "@babel/core";
import type { PluginAPI, PluginObject, NodePath } from "@babel/core";

import { isLessThan } from "verkit";
import { isRequired } from "@babel/helper-compilation-targets";

import {
  buildPrivateNamesNodes,
  buildPrivateNamesMap,
  transformPrivateNamesUsage,
  buildFieldsInitNodes,
  buildCheckInRHS,
} from "./fields.ts";
import type { PropPath } from "./fields.ts";
import createDecoratorTransform, {
  buildNamedEvaluationVisitor,
} from "./decorators.ts";
import type { DecoratorVersionKind } from "./decorators.ts";

import {
  injectInitialization,
  extractComputedKeys,
  getLoopBodyScope,
  registerInsertedNodes,
} from "./misc.ts";
import {
  enableFeature,
  FEATURES,
  isLoose,
  shouldTransform,
} from "./features.ts";
import {
  assertFieldTransformed,
  assertTypeScriptAccessorTransformed,
} from "./typescript.ts";
import compatData from "../data/compat.json" with { type: "json" };

export {
  FEATURES,
  enableFeature,
  injectInitialization,
  buildCheckInRHS,
  buildNamedEvaluationVisitor,
};

const versionKey = "@babel/plugin-class-features/version";

interface Options {
  name: string;
  feature: number;
  loose?: boolean;
  inherits?: PluginObject["inherits"];
  manipulateOptions?: PluginObject["manipulateOptions"];
  api: PluginAPI;
  decoratorVersion?: DecoratorVersionKind | "2018-09";
}

export function createClassFeaturePlugin({
  name,
  feature,
  loose,
  manipulateOptions,
  api,
  inherits,
}: Options): PluginObject {
  if (feature & FEATURES.decorators) {
    return createDecoratorTransform(api, "2023-11", inherits);
  }

  const setPublicClassFields = api.assumption("setPublicClassFields");
  const privateFieldsAsSymbols = api.assumption("privateFieldsAsSymbols");
  const privateFieldsAsProperties = api.assumption("privateFieldsAsProperties");
  const noUninitializedPrivateFieldAccess =
    api.assumption("noUninitializedPrivateFieldAccess") ?? false;
  const constantSuper = api.assumption("constantSuper");
  const noDocumentAll = api.assumption("noDocumentAll") ?? false;
  const targets = api.targets();

  if (privateFieldsAsProperties && privateFieldsAsSymbols) {
    throw new Error(
      `Cannot enable both the "privateFieldsAsProperties" and ` +
        `"privateFieldsAsSymbols" assumptions as the same time.`,
    );
  }
  const privateFieldsAsSymbolsOrProperties =
    privateFieldsAsProperties || privateFieldsAsSymbols;

  if (loose === true) {
    type AssumptionName = Parameters<PluginAPI["assumption"]>[0];
    const explicit: `"${AssumptionName}"`[] = [];

    if (setPublicClassFields !== undefined) {
      explicit.push(`"setPublicClassFields"`);
    }
    if (privateFieldsAsProperties !== undefined) {
      explicit.push(`"privateFieldsAsProperties"`);
    }
    if (privateFieldsAsSymbols !== undefined) {
      explicit.push(`"privateFieldsAsSymbols"`);
    }
    if (explicit.length !== 0) {
      console.warn(
        `[${name}]: You are using the "loose: true" option and you are` +
          ` explicitly setting a value for the ${explicit.join(" and ")}` +
          ` assumption${explicit.length > 1 ? "s" : ""}. The "loose" option` +
          ` can cause incompatibilities with the other class features` +
          ` plugins, so it's recommended that you replace it with the` +
          ` following top-level option:\n` +
          `\t"assumptions": {\n` +
          `\t\t"setPublicClassFields": true,\n` +
          `\t\t"privateFieldsAsSymbols": true\n` +
          `\t}`,
      );
    }
  }

  return {
    name,
    manipulateOptions,
    inherits,

    pre(file) {
      enableFeature(file, feature, loose ?? false);

      if (
        !file.get(versionKey) ||
        isLessThan(file.get(versionKey), PACKAGE_JSON.version)
      ) {
        file.set(versionKey, PACKAGE_JSON.version);
      }
    },
    visitor: {
      Class(path, { file }) {
        if (file.get(versionKey) !== PACKAGE_JSON.version) return;

        if (!shouldTransform(path, file)) return;

        const pathIsClassDeclaration = path.isClassDeclaration();

        if (pathIsClassDeclaration) assertFieldTransformed(path);

        const loose = isLoose(file, feature);

        let constructor: NodePath<t.ClassMethod>;
        const props: PropPath[] = [];
        const elements = [];
        const computedPaths: NodePath<t.ClassProperty | t.ClassMethod>[] = [];
        const privateNames = new Set<string>();
        const body = path.get("body");

        let accessorPath: NodePath<t.ClassAccessorProperty> | undefined;
        for (const path of body.get("body")) {
          if (!path.isClassAccessorProperty()) continue;
          // Check all of them before suggesting the decorators plugin, which
          // would compile TypeScript abstract accessors to real ones.
          assertTypeScriptAccessorTransformed(path);
          accessorPath ??= path;
        }
        if (accessorPath) {
          // It would be compiled as a field, without its getter and setter.
          throw accessorPath.buildCodeFrameError(
            "Class accessor properties are not compiled by this transform. " +
              'Please make sure that "@babel/plugin-proposal-decorators" comes ' +
              "*before* the other class features plugins.",
          );
        }

        const isPublicClassFieldsTransformRequired = isRequired(
          "public_class_fields",
          targets,
          { compatData },
        );
        if (
          !isPublicClassFieldsTransformRequired &&
          body
            .get("body")
            .every(
              element => element.isClassMethod() || element.isClassProperty(),
            )
        ) {
          return;
        }

        for (const path of body.get("body")) {
          if (
            // check path.node.computed is enough, but ts will complain
            (path.isClassProperty() || path.isClassMethod()) &&
            path.node.computed
          ) {
            computedPaths.push(path);
          }

          if (path.isPrivate()) {
            const { name } = path.node.key.id;
            const getName = `get ${name}`;
            const setName = `set ${name}`;

            if (path.isClassPrivateMethod()) {
              if (path.node.kind === "get") {
                if (
                  privateNames.has(getName) ||
                  (privateNames.has(name) && !privateNames.has(setName))
                ) {
                  throw path.buildCodeFrameError("Duplicate private field");
                }
                privateNames.add(getName).add(name);
              } else if (path.node.kind === "set") {
                if (
                  privateNames.has(setName) ||
                  (privateNames.has(name) && !privateNames.has(getName))
                ) {
                  throw path.buildCodeFrameError("Duplicate private field");
                }
                privateNames.add(setName).add(name);
              }
            } else {
              if (
                (privateNames.has(name) &&
                  !privateNames.has(getName) &&
                  !privateNames.has(setName)) ||
                (privateNames.has(name) &&
                  (privateNames.has(getName) || privateNames.has(setName)))
              ) {
                throw path.buildCodeFrameError("Duplicate private field");
              }

              privateNames.add(name);
            }
          }

          if (path.isClassMethod({ kind: "constructor" })) {
            constructor = path;
          } else {
            elements.push(path);
            if (path.isProperty() || path.isPrivate() || path.isStaticBlock()) {
              // Accessor properties have been rejected above
              props.push(path as PropPath);
            }
          }
        }

        if (!props.length) return;

        const innerBinding = path.node.id;
        let ref: t.Identifier | null;
        if (!innerBinding || !pathIsClassDeclaration) {
          (path as NodePath<t.ClassExpression>).ensureFunctionName(false);
          ref = path.scope.generateUidIdentifier(innerBinding?.name || "Class");
        }

        const classRefForDefine = ref! ?? t.cloneNode(innerBinding);

        const privateNamesMap = buildPrivateNamesMap(
          classRefForDefine.name,
          privateFieldsAsSymbolsOrProperties ?? loose,
          props,
        );
        const loopBody = getLoopBodyScope(path);
        const loopScope = loopBody?.scope;
        const privateNamesNodes = buildPrivateNamesNodes(
          privateNamesMap,
          privateFieldsAsProperties ?? loose,
          privateFieldsAsSymbols ?? false,
          file,
          loopScope,
          loopBody?.reevaluated,
        );

        transformPrivateNamesUsage(
          classRefForDefine,
          path,
          privateNamesMap,
          {
            privateFieldsAsProperties:
              privateFieldsAsSymbolsOrProperties ?? loose,
            noUninitializedPrivateFieldAccess,
            noDocumentAll,
            innerBinding,
          },
          file,
        );

        const keysNodes = extractComputedKeys(path, computedPaths, file);
        const {
          staticNodes,
          pureStaticNodes,
          instanceNodes,
          lastInstanceNodeReturnsThis,
          classBindingNode,
          wrapClass,
        } = buildFieldsInitNodes(
          // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
          ref!,
          path.node.superClass,
          props,
          privateNamesMap,
          file,
          setPublicClassFields ?? loose,
          privateFieldsAsSymbolsOrProperties ?? loose,
          noUninitializedPrivateFieldAccess,
          constantSuper ?? loose,
          innerBinding,
          loopScope,
        );

        if (instanceNodes.length > 0) {
          injectInitialization(
            path,
            constructor!,
            instanceNodes,
            (referenceVisitor, state) => {
              for (const prop of props) {
                if (t.isStaticBlock(prop.node) || prop.node.static) continue;
                prop.traverse(referenceVisitor, state);
              }
            },
            lastInstanceNodeReturnsThis,
          );
        }

        // rename to make ts happy
        const wrappedPath = wrapClass(path);
        // The paths of the inserted statements, or the expression that
        // replaced the class expression
        const insertedPaths: NodePath[] = [];
        const record = (paths: NodePath | NodePath[]) => {
          if (pathIsClassDeclaration) insertedPaths.push(...[paths].flat());
        };
        record(wrappedPath.insertBefore([...privateNamesNodes, ...keysNodes]));
        if (staticNodes.length > 0) {
          record(wrappedPath.insertAfter(staticNodes));
        }
        if (pureStaticNodes.length > 0) {
          record(
            wrappedPath
              .find(parent => parent.isStatement() || parent.isDeclaration())!
              .insertAfter(pureStaticNodes),
          );
        }
        if (classBindingNode != null && pathIsClassDeclaration) {
          record(wrappedPath.insertAfter(classBindingNode));
        }
        registerInsertedNodes(
          pathIsClassDeclaration ? insertedPaths : [wrappedPath],
        );
      },
    },
  };
}
