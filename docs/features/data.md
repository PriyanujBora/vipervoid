# Data feature inventory

The table links to each original tool. The control sample records visible labels from a clean browser session before supplying a file. Additional states can appear after import. “Registered” identifies a callable implementation in this build. Fixture labels identify routes exercised by the broad result audits. For other focused checks and remaining control-level evidence, see the [verification ledger](../verification.md).

| Source feature | Source evidence and visible controls | Local implementation and acceptance |
| --- | --- | --- |
| [CSV Studio](https://jellykit.site/tools/csv-studio/) | Choose file | **Passed Data, code and text fixture.** Profile, clean, sort, filter, chart and export delimited tables. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [JSON Studio](https://jellykit.site/tools/json-studio/) | Copy · Export · Raw · Tree · Table · Schema | **Passed Data, code and text fixture.** Format, validate, query, and convert JSON into schema, YAML, CSV or TypeScript. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [CSV Analyzer](https://jellykit.site/tools/csv-analyzer/) | Choose file | **Passed Data, code and text fixture.** Profile each column’s inferred type, missing values and statistics. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [CSV Cleaner](https://jellykit.site/tools/csv-cleaner/) | Choose file | **Passed Data, code and text fixture.** Trim, deduplicate, remove empty records and rename one column. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [CSV Charts](https://jellykit.site/tools/csv-chart/) | Choose file | **Passed Data, code and text fixture.** Create a bar, line, scatter, histogram or pie chart. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [Duplicate Row Finder](https://jellykit.site/tools/csv-duplicates/) | Choose file | **Passed Data, code and text fixture.** Count and export with duplicate rows removed. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [Missing Value Analyzer](https://jellykit.site/tools/csv-missing/) | Choose file | **Passed Data, code and text fixture.** Count empty or whitespace-only cells in every column. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [Column Splitter](https://jellykit.site/tools/csv-split-column/) | Choose file | **Passed Data, code and text fixture.** Split one column by a separator and keep other columns. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [Column Merger](https://jellykit.site/tools/csv-merge-columns/) | Choose file | **Passed Data, code and text fixture.** Join selected fields into a new column and optionally remove the originals. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [Sort & Filter Data](https://jellykit.site/tools/csv-sort-filter/) | Choose file | **Passed Data, code and text fixture.** Sort by a single column and filter on a comparison. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [CSV to JSON](https://jellykit.site/tools/csv-to-json/) | Swap · Copy · Export · CSV · Open file · Clear | **Passed Data, code and text fixture.** Convert between CSV and JSON with optional nesting and type detection. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [JSON to CSV](https://jellykit.site/tools/json-to-csv/) | Swap · Copy · Export · JSON · Open file · Clear | **Passed Data, code and text fixture.** Convert between CSV and JSON with optional nesting and type detection. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [JSON Formatter](https://jellykit.site/tools/json-formatter/) | Copy · Export · Raw · Tree · Table · Schema | **Passed File-free fixture.** Beautify or minify JSON with configurable indentation. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON Validator](https://jellykit.site/tools/json-validator/) | Copy · Export · Raw · Tree · Table · Schema | **Passed File-free fixture.** Check syntax and report the parse error location where available. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON Viewer](https://jellykit.site/tools/json-viewer/) | Copy · Export · Raw · Tree · Table · Schema | **Passed Data, code and text fixture.** Inspect JSON using formatted data or a map of leaf paths. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON Schema Generator](https://jellykit.site/tools/json-schema/) | Copy · Export · Raw · Tree · Table · Schema | **Passed Data, code and text fixture.** Infer object properties, array items and value types from a sample. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON Diff](https://jellykit.site/tools/json-diff/) | Swap · Export patch · ORIGINAL · Open file · Clear · Original text | **Passed Data, code and text fixture.** Compare JSON values independent of object key order. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [TSV to CSV](https://jellykit.site/tools/tsv-to-csv/) | Input delimiter · Detect (Tab) / Comma , · Output delimiter · Comma , / Tab ⇥ · When needed · Always | **Passed File-free fixture.** Convert tab-separated text to comma-separated CSV. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [CSV to TSV](https://jellykit.site/tools/csv-to-tsv/) | Input delimiter · Detect (Comma) / Comma , · Output delimiter · Comma , / Tab ⇥ · When needed · Always | **Passed File-free fixture.** Convert comma-separated input to tab-separated text. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [CSV Delimiter Converter](https://jellykit.site/tools/csv-delimiter-converter/) | Input delimiter · Detect (Comma) / Comma , · Output delimiter · Comma , / Tab ⇥ · When needed · Always | **Passed File-free fixture.** Convert comma, semicolon, tab and pipe delimiters while preserving quoted values. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [CSV Validator](https://jellykit.site/tools/csv-validator/) | Input delimiter · Detect (Comma) / Comma , · INPUT · Open file · Clear · Input | **Passed Data, code and text fixture.** Find parsing errors, ragged records and invalid headers. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [CSV Formatter](https://jellykit.site/tools/csv-formatter/) | Input delimiter · Detect (Comma) / Comma , · Output delimiter · Comma , / Tab ⇥ · When needed · Always | **Passed Data, code and text fixture.** Normalize line endings, quotes, delimiter and surrounding whitespace. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [Statistics Calculator](https://jellykit.site/tools/statistics-calculator/) | Numbers | **Passed Data, code and text fixture.** Summarize center, spread, percentiles and outliers. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |
| [Standard Deviation Calculator](https://jellykit.site/tools/standard-deviation/) | Numbers | **Passed Data, code and text fixture.** Compute sample and population standard deviations and variances. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Percentile Calculator](https://jellykit.site/tools/percentile-calculator/) | Numbers | **Passed Data, code and text fixture.** Compute quartiles, IQR and selected percentiles. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |
| [YAML ⇄ JSON](https://jellykit.site/tools/yaml-json/) | Format YAML · YAML → JSON · JSON → YAML · Indent · 2 · 4 | **Passed Data, code and text fixture.** Convert between YAML and JSON using local parsers. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON Minifier](https://jellykit.site/tools/json-minifier/) | Operation · Minify / Sort keys · JSON · Open file · Clear · RESULT | **Passed File-free fixture.** Remove insignificant whitespace from a JSON document. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON Sort Keys](https://jellykit.site/tools/json-sort-keys/) | Operation · Minify / Sort keys · Indent · 2 · 4 · JSON | **Passed File-free fixture.** Alphabetize keys recursively without changing array order. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON Flatten](https://jellykit.site/tools/json-flatten/) | Operation · Minify / Sort keys · Separator · a.b · a_b · a/b | **Passed File-free fixture.** Convert nested JSON to paths with a configurable separator. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON Unflatten](https://jellykit.site/tools/json-unflatten/) | Operation · Minify / Sort keys · Separator · a.b · a_b · a/b | **Passed File-free fixture.** Rebuild nested JSON from paths with a configurable separator. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON Escape](https://jellykit.site/tools/json-escape/) | Operation · Minify / Sort keys · TEXT · Open file · Clear · Text | **Passed File-free fixture.** Encode input text as an escaped JSON string literal. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON Unescape](https://jellykit.site/tools/json-unescape/) | Operation · Minify / Sort keys · JSON · Open file · Clear · TEXT | **Passed File-free fixture.** Decode a JSON string literal to plain text. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSONPath Tester](https://jellykit.site/tools/json-path/) | Operation · Minify / Sort keys · JSONPath · Indent · 2 · 4 | **Passed File-free fixture.** Select values with dot paths, filters, recursive descent or wildcards. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON to TypeScript](https://jellykit.site/tools/json-to-typescript/) | Operation · Minify / Sort keys · JSON · Open file · Clear · TYPESCRIPT | **Passed File-free fixture.** Infer TypeScript types and interfaces from JSON samples. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [CSV to SQL INSERT](https://jellykit.site/tools/csv-to-sql/) | Dialect · PostgreSQL / MySQL · CSV · JSON · Table · Rows per INSERT | **Passed Data, code and text fixture.** Generate quoted SQL INSERT batches and an optional CREATE TABLE statement. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [JSON to SQL INSERT](https://jellykit.site/tools/json-to-sql/) | Dialect · PostgreSQL / MySQL · CSV · JSON · Table · Rows per INSERT | **Passed Data, code and text fixture.** Generate SQL INSERT batches from an array of JSON objects. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [Mock Data Generator](https://jellykit.site/tools/mock-data-generator/) | Copy · Download .json · Field 1 name · Field 1 type · Field 1 empty values · Remove field 1 | **Passed Data, code and text fixture.** Generate reproducible synthetic records in JSON, CSV, SQL or TypeScript. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [Mock CSV Generator](https://jellykit.site/tools/mock-csv/) | Copy · Download .csv · Field 1 name · Field 1 type · Field 1 empty values · Remove field 1 | **Passed Data, code and text fixture.** Generate seeded CSV data. Supply a JSON object of generator names or choice arrays. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |

## Observed controls by tool

These are functional labels grouped from the reference interface. Repeated navigation, copy buttons, sample values and article headings are omitted. The second sample appears only where the fixture exposed a different state. A label records an affordance, and output correctness still requires a test.

### CSV Studio

On open · Choose file

With a synthetic CSV · Undo · Open… · Export · Table · Columns · Chart · Search all columns · name: click for column details · Sort by name · count: click for column details · Sort by count · CLEAN DATASET · Trim spaces · Dedupe · Empty rows · Empty columns · FIND & REPLACE · Find · Replace with · All columns · Selected column · Regex · Match case · Whole cell · Replace all · COLUMN · MERGE COLUMNS · EXPORT · CSV · TSV · JSON · Only rows matching search & filters · Download CSV · PARSING

### JSON Studio

On open · Export · Raw · Tree · Table · Schema · YAML · CSV · Open · Sample · JSON input · DOCUMENT · FORMATTING · Indentation · 2 spaces · 4 spaces · Tab · Sort keys alphabetically · JSON Lines (one value per line) · Beautify · Minify

### CSV Analyzer

On open · Choose file

With a synthetic CSV · Undo · Open… · Export · Table · Columns · Chart · Search all columns · name TEXT 2 unique 0.0% missing A 1 B 1 · count INTEGER 2 unique 0.0% missing min 1 mean 1.5 max 2 · CLEAN DATASET · Trim spaces · Dedupe · Empty rows · Empty columns · FIND & REPLACE · Find · Replace with · All columns · Selected column · Regex · Match case · Whole cell · Replace all · COLUMN · MERGE COLUMNS · EXPORT · CSV · TSV · JSON · Only rows matching search & filters · Download CSV · PARSING

### CSV Cleaner

On open · Choose file

With a synthetic CSV · Undo · Open… · Export · Table · Columns · Chart · Search all columns · name: click for column details · Sort by name · count: click for column details · Sort by count · CLEAN DATASET · Trim spaces · Dedupe · Empty rows · Empty columns · FIND & REPLACE · Find · Replace with · All columns · Selected column · Regex · Match case · Whole cell · Replace all · COLUMN · MERGE COLUMNS · EXPORT · CSV · TSV · JSON · Only rows matching search & filters · Download CSV · PARSING

### CSV Charts

On open · Choose file

With a synthetic CSV · Undo · Open… · Export · Table · Columns · Chart · Search all columns · Bar · Line · Area · Histogram · Scatter · Pie · Group by (X) · name / count · Measure · Count / Sum / Average / Min / Max · PNG · SVG · CLEAN DATASET · Trim spaces · Dedupe · Empty rows · Empty columns · FIND & REPLACE · Find · Replace with · All columns · Selected column · Regex · Match case · Whole cell · Replace all · COLUMN · MERGE COLUMNS · EXPORT · CSV · TSV · JSON · Only rows matching search & filters · Download CSV · PARSING

### Duplicate Row Finder

On open · Choose file

With a synthetic CSV · Undo · Open… · Export · Table · Columns · Chart · Search all columns · name: click for column details · Sort by name · count: click for column details · Sort by count · CLEAN DATASET · Trim spaces · Dedupe · Empty rows · Empty columns · FIND & REPLACE · Find · Replace with · All columns · Selected column · Regex · Match case · Whole cell · Replace all · COLUMN · MERGE COLUMNS · EXPORT · CSV · TSV · JSON · Only rows matching search & filters · Download CSV · PARSING

### Missing Value Analyzer

On open · Choose file

With a synthetic CSV · Undo · Open… · Export · Table · Columns · Chart · Search all columns · name TEXT 2 unique 0.0% missing A 1 B 1 · count INTEGER 2 unique 0.0% missing min 1 mean 1.5 max 2 · CLEAN DATASET · Trim spaces · Dedupe · Empty rows · Empty columns · FIND & REPLACE · Find · Replace with · All columns · Selected column · Regex · Match case · Whole cell · Replace all · COLUMN · MERGE COLUMNS · EXPORT · CSV · TSV · JSON · Only rows matching search & filters · Download CSV · PARSING

### Column Splitter

On open · Choose file

With a synthetic CSV · Undo · Open… · Export · Table · Columns · Chart · Search all columns · name: click for column details · Sort by name · count: click for column details · Sort by count · CLEAN DATASET · Trim spaces · Dedupe · Empty rows · Empty columns · FIND & REPLACE · Find · Replace with · All columns · Selected column · Regex · Match case · Whole cell · Replace all · COLUMN · MERGE COLUMNS · EXPORT · CSV · TSV · JSON · Only rows matching search & filters · Download CSV · PARSING

### Column Merger

On open · Choose file

With a synthetic CSV · Undo · Open… · Export · Table · Columns · Chart · Search all columns · name: click for column details · Sort by name · count: click for column details · Sort by count · CLEAN DATASET · Trim spaces · Dedupe · Empty rows · Empty columns · FIND & REPLACE · Find · Replace with · All columns · Selected column · Regex · Match case · Whole cell · Replace all · COLUMN · MERGE COLUMNS · EXPORT · CSV · TSV · JSON · Only rows matching search & filters · Download CSV · PARSING

### Sort & Filter Data

On open · Choose file

With a synthetic CSV · Undo · Open… · Export · Table · Columns · Chart · Search all columns · name: click for column details · Sort by name · count: click for column details · Sort by count · CLEAN DATASET · Trim spaces · Dedupe · Empty rows · Empty columns · FIND & REPLACE · Find · Replace with · All columns · Selected column · Regex · Match case · Whole cell · Replace all · COLUMN · MERGE COLUMNS · EXPORT · CSV · TSV · JSON · Only rows matching search & filters · Download CSV · PARSING

### CSV to JSON

On open · Swap · Export · CSV · Open file · Clear · Input · JSON · Output · CONVERSION · Direction · JSON → CSV · CSV → JSON · Delimiter · Comma · Semicolon · Tab · Pipe · Detect numbers, booleans and nulls · Nest dotted headers (a.b → {a:{b}})

### JSON to CSV

On open · Swap · Export · JSON · Open file · Clear · Input · CSV · Output · CONVERSION · Direction · JSON → CSV · CSV → JSON · Delimiter · Comma · Semicolon · Tab · Pipe

With a synthetic CSV · Detect numbers, booleans and nulls · Nest dotted headers (a.b → {a:{b}})

### JSON Formatter

On open · Export · Raw · Tree · Table · Schema · YAML · CSV · Open · Sample · JSON input · DOCUMENT · FORMATTING · Indentation · 2 spaces · 4 spaces · Tab · Sort keys alphabetically · JSON Lines (one value per line) · Beautify · Minify

### JSON Validator

On open · Export · Raw · Tree · Table · Schema · YAML · CSV · Open · Sample · JSON input · DOCUMENT · FORMATTING · Indentation · 2 spaces · 4 spaces · Tab · Sort keys alphabetically · JSON Lines (one value per line) · Beautify · Minify

### JSON Viewer

On open · Export · Raw · Tree · Table · Schema · YAML · CSV · Expand all · Collapse all · Open · Sample · DOCUMENT · FORMATTING · Indentation · 2 spaces · 4 spaces · Tab · Sort keys alphabetically · JSON Lines (one value per line) · Beautify · Minify

With a synthetic JSON · Collapse

### JSON Schema Generator

On open · Export · Raw · Tree · Table · Schema · YAML · CSV · Open · Sample · DOCUMENT · FORMATTING · Indentation · 2 spaces · 4 spaces · Tab · Sort keys alphabetically · JSON Lines (one value per line) · Beautify · Minify

### JSON Diff

On open · Swap · Export patch · ORIGINAL · Open file · Clear · Original text · MODIFIED · Modified text · Text / code · JSON (semantic) · Side by side · Unified · Ignore whitespace · Ignore case · Load sample

### TSV to CSV

On open · Input delimiter · Detect (Tab) / Comma , / Tab ⇥ / Semicolon ; / Pipe \| · Output delimiter · Comma , / Tab ⇥ / Semicolon ; / Pipe \| · When needed · Always · Trim cells · Windows line endings · INPUT · Open file · Clear · Input · OUTPUT · Download · Output

### CSV to TSV

On open · Input delimiter · Detect (Comma) / Comma , / Tab ⇥ / Semicolon ; / Pipe \| · Output delimiter · Comma , / Tab ⇥ / Semicolon ; / Pipe \| · When needed · Always · Trim cells · Windows line endings · INPUT · Open file · Clear · Input · OUTPUT · Download · Output

### CSV Delimiter Converter

On open · Input delimiter · Detect (Comma) / Comma , / Tab ⇥ / Semicolon ; / Pipe \| · Output delimiter · Comma , / Tab ⇥ / Semicolon ; / Pipe \| · When needed · Always · Trim cells · Windows line endings · INPUT · Open file · Clear · Input · OUTPUT · Download · Output

### CSV Validator

On open · Input delimiter · Detect (Comma) / Comma , / Tab ⇥ / Semicolon ; / Pipe \| · INPUT · Open file · Clear · Input · PROBLEMS · Download

### CSV Formatter

On open · Input delimiter · Detect (Comma) / Comma , / Tab ⇥ / Semicolon ; / Pipe \| · Output delimiter · Comma , / Tab ⇥ / Semicolon ; / Pipe \| · When needed · Always · Trim cells · Windows line endings · INPUT · Open file · Clear · Input · OUTPUT · Download · Output

### Statistics Calculator

On open · Numbers

### Standard Deviation Calculator

On open · Numbers

### Percentile Calculator

On open · Numbers

### YAML ⇄ JSON

On open · Format YAML · YAML → JSON · JSON → YAML · Indent · 2 · 4 · YAML · Open file · Clear · JSON · Download

### JSON Minifier

On open · Operation · Minify / Sort keys / Flatten / Unflatten / Escape as string / Unescape string / … · JSON · Open file · Clear · RESULT · Download · Result

### JSON Sort Keys

On open · Operation · Minify / Sort keys / Flatten / Unflatten / Escape as string / Unescape string / … · Indent · 2 · 4 · JSON · Open file · Clear · RESULT · Download · Result

### JSON Flatten

On open · Operation · Minify / Sort keys / Flatten / Unflatten / Escape as string / Unescape string / … · Separator · a.b · a_b · a/b · Indent · 2 · 4 · JSON · Open file · Clear · RESULT · Download · Result

### JSON Unflatten

On open · Operation · Minify / Sort keys / Flatten / Unflatten / Escape as string / Unescape string / … · Separator · a.b · a_b · a/b · Indent · 2 · 4 · JSON · Open file · Clear · RESULT · Download · Result

### JSON Escape

On open · Operation · Minify / Sort keys / Flatten / Unflatten / Escape as string / Unescape string / … · TEXT · Open file · Clear · Text · RESULT · Download · Result

### JSON Unescape

On open · Operation · Minify / Sort keys / Flatten / Unflatten / Escape as string / Unescape string / … · JSON · Open file · Clear · TEXT · Download · Text

### JSONPath Tester

On open · Operation · Minify / Sort keys / Flatten / Unflatten / Escape as string / Unescape string / … · JSONPath · Indent · 2 · 4 · JSON · Open file · Clear · MATCHES · Download · Matches

### JSON to TypeScript

On open · Operation · Minify / Sort keys / Flatten / Unflatten / Escape as string / Unescape string / … · JSON · Open file · Clear · TYPESCRIPT · Download · TypeScript

### CSV to SQL INSERT

On open · Dialect · PostgreSQL / MySQL / MariaDB / SQLite / SQL Server · CSV · JSON · Table · Rows per INSERT · CREATE TABLE · Empty → NULL · Open file · Clear · SQL · Download

### JSON to SQL INSERT

On open · Dialect · PostgreSQL / MySQL / MariaDB / SQLite / SQL Server · CSV · JSON · Table · Rows per INSERT · CREATE TABLE · Empty → NULL · Open file · Clear · SQL · Download

### Mock Data Generator

On open · Download .json · Field 1 name · Field 1 type · Field 1 empty values · Remove field 1 · Field 2 name · Field 2 type · Field 2 empty values · Remove field 2 · Field 3 name · Field 3 type · Field 3 empty values · Remove field 3 · Field 4 name · Field 4 type · Field 4 min · Field 4 max · Remove field 4 · Field 5 name · Field 5 type · Field 5 options · Remove field 5 · Field 6 name · Field 6 type · Field 6 empty values · Remove field 6 · Add field · ROWS · 10 · 100 · 1,000 · 10,000 · Custom count · New random values · EXPORT · JSON · CSV · SQL · TS

### Mock CSV Generator

On open · Download .csv · Field 1 name · Field 1 type · Field 1 empty values · Remove field 1 · Field 2 name · Field 2 type · Field 2 empty values · Remove field 2 · Field 3 name · Field 3 type · Field 3 empty values · Remove field 3 · Field 4 name · Field 4 type · Field 4 min · Field 4 max · Remove field 4 · Field 5 name · Field 5 type · Field 5 options · Remove field 5 · Field 6 name · Field 6 type · Field 6 empty values · Remove field 6 · Add field · ROWS · 10 · 100 · 1,000 · 10,000 · Custom count · New random values · EXPORT · JSON · CSV · SQL · TS
