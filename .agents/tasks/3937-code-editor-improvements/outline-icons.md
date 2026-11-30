# Outline: Solidity kind → icon

The icon each kind of Solidity declaration gets in the Outline section, and the Monaco `SymbolKind` it is
reported as to the document symbol provider. The icons are codicons from the font Monaco 0.52.2 loads; each
`codicon-symbol-*` class ships in Monaco's stylesheet with its glyph and its theme color.

| Solidity declaration | Icon class | Monaco `SymbolKind` |
| --- | --- | --- |
| contract | `codicon-symbol-class` | `Class` |
| interface | `codicon-symbol-interface` | `Interface` |
| library | `codicon-symbol-namespace` | `Namespace` |
| constructor | `codicon-symbol-constructor` | `Constructor` |
| function | `codicon-symbol-method` | `Method` |
| modifier | `codicon-symbol-operator` | `Operator` |
| event | `codicon-symbol-event` | `Event` |
| error | `codicon-symbol-null` | `Null` |
| struct | `codicon-symbol-struct` | `Struct` |
| enum | `codicon-symbol-enum` | `Enum` |
| state variable | `codicon-symbol-field` | `Field` |
| file-level function | `codicon-symbol-function` | `Function` |
| file-level constant | `codicon-symbol-constant` | `Constant` |

Solidity has no counterpart in the icon set for `modifier` and `error`. The rows above are a proposal: the
developer judges them in the running editor and may swap them. `error` must not share the `event` icon, so
the two groups stay distinguishable.
