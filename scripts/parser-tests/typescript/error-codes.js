/*
This file includes the code of TS Diagnostics error that should also be thrown from babel-parser.
The TypeScript parser is highly tolerant on errors so these error would not produce parseDiagnostics which can be checked
in the parser test runner. We check these error codes against the stderr log in the build/typescript/tsc/testdata/baselines/reference/compiler

Note that babel-parser should not throw for the TypeChecking Diagnostics

The commented out diagnostic codes will introduce false positive cases that should be addressed in separate PRs.
*/

export default [
  "TS1002", // Unterminated string literal.
  "TS1003", // Identifier expected.
  "TS1005", // '{0}' expected.
  "TS1009", // Trailing comma not allowed.
  "TS1011", // An element access expression should take an argument.
  "TS1014", // A rest parameter must be last in a parameter list.
  "TS1017", // An index signature cannot have a rest parameter.
  "TS1019", // An index signature parameter cannot have a question mark.
  "TS1025", // An index signature cannot have a trailing comma.
  "TS1028", // Accessibility modifier already seen.
  "TS1029", // '{0}' modifier must precede '{1}' modifier.
  "TS1030", // '{0}' modifier already seen.
  "TS1031", // '{0}' modifier cannot appear on a class element.
  "TS1034", // 'super' must be followed by an argument list or member access.
  "TS1038", // A 'declare' modifier cannot be used in an already ambient context.
  "TS1039", // Initializers are not allowed in ambient contexts.
  "TS1042", // '{0}' modifier cannot be used here.
  "TS1044", // '{0}' modifier cannot appear on a module or namespace element.
  "TS1048", // A rest parameter cannot have an initializer.
  "TS1049", // A 'set' accessor must have exactly one parameter.
  "TS1053", // A 'set' accessor cannot have rest parameter.
  "TS1054", // A 'get' accessor cannot have parameters.
  "TS1071", // '{0}' modifier cannot appear on an index signature.
  "TS1079", // A '{0}' modifier cannot be used with an import declaration.
  "TS1089", // '{0}' modifier cannot appear on a constructor declaration.
  "TS1090", // '{0}' modifier cannot appear on a parameter.
  "TS1096", // An index signature must have exactly one parameter.
  "TS1097", // '{0}' list cannot be empty.
  "TS1098", // Type parameter list cannot be empty.
  "TS1099", // Type argument list cannot be empty.
  "TS1100", // Invalid use of 'arguments' in strict mode.
  "TS1101", // 'with' statements are not allowed in strict mode.
  "TS1102", // 'delete' cannot be called on an identifier in strict mode.
  "TS1104", // A 'continue' statement can only be used within an enclosing iteration statement.
  "TS1105", // A 'break' statement can only be used within an enclosing iteration or switch statement.
  "TS1107", // Jump target cannot cross function boundary.
  "TS1108", // A 'return' statement can only be used within a function body.
  "TS1109", // Expression expected.
  "TS1110", // Type expected.
  "TS1113", // A 'default' clause cannot appear more than once in a 'switch' statement.
  "TS1114", // Duplicate label '{0}'.
  "TS1115", // A 'continue' statement can only jump to a label of an enclosing iteration statement.
  "TS1116", // A 'break' statement can only jump to a label of an enclosing statement.
  "TS1120", // An export assignment cannot have modifiers.
  "TS1121", // Octal literals are not allowed. Use the syntax '{0}'.
  "TS1123", // Variable declaration list cannot be empty.
  "TS1126", // Unexpected end of text.
  "TS1127", // Invalid character.
  "TS1128", // Declaration or statement expected.
  "TS1135", // Argument expression expected.
  "TS1136", // Property assignment expected.
  "TS1141", // String literal expected.
  "TS1142", // Line break not permitted here.
  "TS1144", // '{' or ';' expected.
  "TS1145", // '{' or JSX element expected.
  "TS1147", // Import declarations in a namespace cannot reference a module.
  "TS1155", // 'const' declarations must be initialized.
  "TS1156", // 'const' declarations can only be declared inside a block.
  "TS1160", // Unterminated template literal.
  "TS1161", // Unterminated regular expression literal.
  "TS1162", // An object member cannot be declared optional.
  "TS1163", // A 'yield' expression is only allowed in a generator body.
  "TS1164", // Computed property names are not allowed in enums.
  "TS1172", // 'extends' clause already seen."
  "TS1173", // 'extends' clause must precede 'implements' clause.
  "TS1174", // Classes can only extend a single class.
  "TS1175", // 'implements' clause already seen.
  "TS1176", // Interface declaration cannot have 'implements' clause.
  "TS1182", // A destructuring declaration must have an initializer.
  "TS1183", // An implementation cannot be declared in ambient contexts.
  "TS1184", // Modifiers cannot appear here.
  "TS1185", // Merge conflict marker encountered.
  "TS1187", // A parameter property may not be declared using a binding pattern.
  "TS1191", // An import declaration cannot have modifiers.
  "TS1194", // Export declarations are not permitted in a namespace.
  "TS1196", // Catch clause variable type annotation must be 'any' or 'unknown' if specified.
  "TS1197", // Catch clause variable cannot have an initializer.
  "TS1198", // An extended Unicode escape value must be between 0x0 and 0x10FFFF inclusive.
  "TS1200", // Line terminator not permitted before arrow.
  "TS1209", // Invalid optional chain from new expression.
  "TS1210", // Code contained in a class is evaluated in JavaScript's strict mode which does not allow this use of 'arguments'.
  "TS1211", // A class declaration without the 'default' modifier must have a name.
  "TS1212", // Identifier expected. '{0}' is a reserved word in strict mode."
  "TS1213", // Identifier expected. '{0}' is a reserved word in strict mode. Class definitions are automatically in strict mode.
  "TS1214", // Identifier expected. '{0}' is a reserved word in strict mode. Modules are automatically in strict mode.
  "TS1215", // Invalid use of 'arguments'. Modules are automatically in strict mode.
  "TS1232", // An import declaration can only be used at the top level of a namespace or module.
  "TS1233", // An export declaration can only be used at the top level of a namespace or module.
  // "TS1235", // A namespace declaration is only allowed at the top level of a namespace or module.
  "TS1244", // Abstract methods can only appear within an abstract class.
  "TS1246", // An interface property cannot have an initializer.
  "TS1247", // A type literal property cannot have an initializer.
  "TS1248", // A class member cannot have the 'const' keyword.
  "TS1253", // Abstract properties can only appear within an abstract class.
  "TS1254", // A 'const' initializer in an ambient context must be a string or numeric literal or literal enum reference.
  "TS1255", // A definite assignment assertion '!' is not permitted in this context.
  "TS1257", // A required element cannot follow an optional element.
  "TS1260", // Keywords cannot contain escape characters.
  "TS1262", // Identifier expected. '{0}' is a reserved word at the top-level of a module.
  "TS1263", // Declarations with initializers cannot also have definite assignment assertions.
  "TS1264", // Declarations with definite assignment assertions must also have type annotations.
  "TS1274", // '{0}' modifier can only appear on a type parameter of a class, interface or type alias
  "TS1275", // 'accessor' modifier can only appear on a property declaration.
  "TS1276", // An 'accessor' property cannot be declared optional.
  "TS1277", // '{0}' modifier can only appear on a type parameter of a function, method or class
  "TS1308", // 'await' expression is only allowed within an async function.
  "TS1312", // '=' can only be used in an object literal property inside a destructuring assignment.
  "TS1317", // A parameter property cannot be declared using a rest parameter.
  "TS1318", // An abstract accessor cannot have an implementation.
  "TS1319", // A default export can only be used in an ECMAScript-style module.
  "TS1338", // 'infer' declarations are only permitted in the 'extends' clause of a conditional type.
  "TS1344", // A label is not allowed here.
  "TS1347", // 'use strict' directive cannot be used with non-simple parameter list.
  "TS1384", // A 'new' expression with type arguments must always be followed by a parenthesized argument list.
  "TS1385", // Function type notation must be parenthesized when used in a union type.
  "TS1386", // Constructor type notation must be parenthesized when used in a union type.
  "TS1434", // Unexpected keyword or identifier.
  "TS1435", // Unknown keyword or identifier. Did you mean '{0}'?
  "TS1437", // Namespace must be given a name.
  "TS1438", // Interface must be given a name.
  "TS1473", // An import declaration can only be used at the top level of a module.
  "TS1477", // An instantiation expression cannot be followed by a property access.
  "TS1487", // Octal escape sequences are not allowed.
  "TS1488", // Escape sequence '\8' is not allowed.
  "TS1490", // File appears to be binary.
  "TS1499", // Unknown regular expression flag.
  "TS1500", // Duplicate regular expression flag.
  "TS1540", // A 'namespace' declaration should not be declared using the 'module' keyword. Please use the 'namespace' keyword instead.
  "TS1552", // An import attributes type may only contain property signatures.
  "TS1553", // An import attributes property must have a type annotation.
  "TS1554", // An import attributes property must have a string literal or identifier name.
  "TS1555", // An import attributes property must have a string literal type annotation.
  "TS1556", // An import attributes property cannot be optional.
  "TS1558", // An import attributes property cannot have a 'readonly' modifier.
  // "TS2300", // Duplicate identifier '{0}'.
  "TS2335", // 'super' can only be referenced in a derived class.
  "TS2337", // Super calls are not permitted outside constructors or in nested functions inside constructors.
  // "TS2340", // Only public and protected methods of the base class are accessible via the 'super' keyword.
  "TS2357", // The operand of an increment or decrement operator must be a variable or a property access.
  "TS2364", // The left-hand side of an assignment expression must be a variable or a property access.
  "TS2369", // A parameter property is only allowed in a constructor implementation.
  "TS2371", // A parameter initializer is only allowed in a function or constructor implementation.
  //"TS2393", // Duplicate function implementation.
  "TS2396", // Duplicate identifier 'arguments'. Compiler uses 'arguments' to initialize rest parameters.
  // "TS2440", // Import declaration conflicts with local declaration of '{0}'.
  "TS2451", // Cannot redeclare block-scoped variable '{0}'.
  "TS2452", // An enum member cannot have a numeric name.
  "TS2463", // A binding pattern parameter cannot be optional in an implementation signature.
  "TS2480", // 'let' is not allowed to be used as a name in 'let' or 'const' declarations.
  "TS2492", // Cannot redeclare identifier '{0}' in catch clause.
  "TS2499", // An interface can only extend an identifier/qualified-name with optional type arguments.
  "TS2523", // 'yield' expressions cannot be used in a parameter initializer.
  "TS2524", // 'await' expressions cannot be used in a parameter initializer.
  // "TS2552", // Cannot find name 'foo'. Did you mean 'zoo'?
  "TS2566", // A rest element cannot have a property name.
  "TS2567", // Enum declarations can only merge with namespace or other enum declarations.
  //"TS2580",
  "TS2481", // Cannot initialize outer scoped variable '{0}' in the same scope as block scoped declaration '{0}'.
  // "TS2567", // Enum declarations can only merge with namespace or other enum declarations.
  "TS2659", // 'super' is only allowed in members of object literal expressions when option 'target' is 'ES2015' or higher.
  "TS2660", // 'super' can only be referenced in members of derived classes or object literal expressions.
  "TS2661", // Cannot export '{0}'. Only local declarations can be exported from a module.
  //"TS2693", // 'interface' only refers to a type, but is being used as a value here.
  "TS2699", // Static property '{0}' conflicts with built-in property 'Function.{0}' of constructor function '{1}'.
  "TS2754", // 'super' may not use type arguments.
  "TS2809", // Declaration or statement expected. This '=' follows a block of statements, so if you intended to write a destructuring assignment, you might need to wrap the the whole assignment in parentheses.
  "TS2815", // 'arguments' cannot be referenced in property initializers.
  "TS2858", // Import attribute values must be string literal expressions.
  "TS2880", // Import assertions have been replaced by import attributes. Use 'with' instead of 'assert'.

  "TS8002", // 'import ... =' can only be used in TypeScript files.
  "TS8003", // 'export =' can only be used in TypeScript files."
  "TS8004", // Type parameter declarations can only be used in TypeScript files.
  "TS8005", // 'implements' clauses can only be used in TypeScript files.
  "TS8006", // '{0}' declarations can only be used in TypeScript files.
  "TS8008", // Type aliases can only be used in TypeScript files.
  "TS8009", // The '{0}' modifier can only be used in TypeScript files.
  "TS8010", // Type annotations can only be used in TypeScript files.
  "TS8011", // Type arguments can only be used in TypeScript files.
  "TS8012", // Parameter modifiers can only be used in TypeScript files.
  "TS8013", // Non-null assertions can only be used in TypeScript files.
  "TS8016", // Type assertion expressions can only be used in TypeScript files.
  "TS8017", // Signature declarations can only be used in TypeScript files.
  "TS8018", // Octal literals are not allowed in enums members initializer.
  "TS17000", // JSX attributes must only be assigned a non-empty 'expression'.
  "TS17008", // JSX element '{0}' has no corresponding closing tag.
  "TS17012", // '{0}' is not a valid meta-property for keyword '{1}'. Did you mean '{2}'?
  "TS17019", // '!' at the end of a type is not valid TypeScript syntax. Did you mean to write '{0}'?
];
