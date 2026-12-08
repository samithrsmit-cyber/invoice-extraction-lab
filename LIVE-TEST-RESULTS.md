# Live browser comparison: six new invoice inputs

Tested December 8, 2026, on [Extraction Lab release 2](https://samithrsmit-cyber.github.io/invoice-extraction-lab/?release=2) in desktop Chrome. All six inputs were newly authored synthetic invoices and were not used for training. Each test requested vendor, total and quantity from one of three records. Both models ran through the same browser UI with no JSON repair. This tests the deployed Q8 base and the same base with the Round 2 LoRA; it is separate from the earlier CPU benchmark.

| Metric | Base | Round 2 |
|---|---:|---:|
| Schema-valid responses | 0/6 | 6/6 |
| Exact fields | 0/18 | 18/18 |
| Completely correct invoices | 0/6 | 6/6 |

Exact fields are scored from the raw parsed JSON; malformed responses earn zero and are included. The base echoed the schema instead of returning usable JSON. The small synthetic set covers several text layouts, not PDF/image extraction, real-world reliability, or official hackathon performance. Generation times are observations from this browser run, excluding model loading.

## Inputs and raw results

### INV-3021 — Similar IDs, target first

Input:

```text
Invoice INV-3021 | Vendor: Marigold Systems | Quantity: 12 | Total: USD 849.37

Invoice INV-3022 | Vendor: Marigold Supply | Quantity: 21 | Total: USD 894.73

Invoice INV-3031 | Vendor: Copper Vale | Quantity: 5 | Total: USD 109.04
```

Expected: `{"vendor":"Marigold Systems","total":849.37,"quantity":12}`

Base (0/3 exact fields, Does not match JSON schema · 4.5 s generation):

```text
JSON Schema:
{
  "type": "object",
  "properties": {
    "vendor": {
      "type": "string",
      "required": ["vendor"],
      "type": "integer"
    },
    "total": {
      "type": "number",
      "required": ["
```

Round 2 (3/3 exact fields, Matches JSON schema · 3.3 s generation):

```text
{"vendor":"Marigold Systems","total":849.37,"quantity":12}
```

### INV-6087 — Target last

Input:

```text
Invoice INV-6088 | Vendor: Clearpath Works | Quantity: 18 | Total: USD 95.62

Invoice INV-6097 | Vendor: Saffron Logistics | Quantity: 4 | Total: USD 239.16

Invoice INV-6087 | Vendor: Bronze Harbor | Quantity: 9 | Total: USD 381.42
```

Expected: `{"vendor":"Bronze Harbor","total":381.42,"quantity":9}`

Base (0/3 exact fields, Does not match JSON schema · 4.4 s generation):

```text
JSON Schema:
{
  "type": "object",
  "properties": {
    "vendor": {
      "type": "string",
      "required": ["vendor"],
      "type": "integer"
    },
    "total": {
      "type": "number",
      "required": ["
```

Round 2 (3/3 exact fields, Matches JSON schema · 3.4 s generation):

```text
{"vendor":"Bronze Harbor","total":381.42,"quantity":9}
```

### INV-7146 — Prose layout, target in middle

Input:

```text
Supplier Moss Valley issued INV-7147. Amount due USD 42.29 for 8 units.

Supplier Amber Circuits issued INV-7146. Amount due USD 308.77 for 19 units.

Supplier Amber Trading issued INV-7156. Amount due USD 380.77 for 11 units.
```

Expected: `{"vendor":"Amber Circuits","total":308.77,"quantity":19}`

Base (0/3 exact fields, Does not match JSON schema · 3.8 s generation):

```text
JSON schema:
{
  "type": "object",
  "properties": {
    "vendor": {
      "type": "string",
      "required": ["vendor"],
      "type": "number",
      "required": ["vendor"],
      "type": "integer"
    },
    "
```

Round 2 (3/3 exact fields, Matches JSON schema · 3.6 s generation):

```text
{"vendor":"Amber Circuits","total":308.77,"quantity":19}
```

### INV-4592 — Line breaks and similar amounts

Input:

```text
Record INV-4593
Total: 710.54 USD
Vendor: Glacier Workshop
Items: 6

Record INV-4602
Total: 701.45 USD
Vendor: Valley Trading
Items: 16

Record INV-4592
Total: 710.45 USD
Vendor: Glacier Works
Items: 11
```

Expected: `{"vendor":"Glacier Works","total":710.45,"quantity":11}`

Base (0/3 exact fields, Does not match JSON schema · 3.8 s generation):

```text
JSON Schema:
{
  "type": "object",
  "properties": {
    "vendor": {
      "type": "string",
      "required": ["vendor"],
      "type": "number",
      "required": ["vendor"],
      "type": "integer"
    },
    "
```

Round 2 (3/3 exact fields, Matches JSON schema · 3.2 s generation):

```text
{"vendor":"Glacier Works","total":710.45,"quantity":11}
```

### INV-5384 — CSV-style layout

Input:

```text
Invoice ID, Vendor, Quantity, Total USD
INV-5385, Delta Workshop, 17, 192.48
INV-5384, Granite Harbor, 6, 291.84
INV-5394, Granite Labs, 12, 829.14
```

Expected: `{"vendor":"Granite Harbor","total":291.84,"quantity":6}`

Base (0/3 exact fields, Does not match JSON schema · 3.9 s generation):

```text
JSON Schema:
{
  "type": "object",
  "properties": {
    "vendor": {
      "type": "string",
      "required": ["vendor"],
      "type": "number",
      "default": 1
    },
    "total": {
      "type": "number
```

Round 2 (3/3 exact fields, Matches JSON schema · 3.0 s generation):

```text
{"vendor":"Granite Harbor","total":291.84,"quantity":6}
```

### INV-8273 — Email-style invoice

Input:

```text
Payment reminders

For invoice INV-8274, please send USD 430.66 to Pine Dispatch for 10 units.

For invoice INV-8273, please send USD 403.66 to Pine Ridge for 14 units.

For invoice INV-8283, please send USD 460.33 to Birch Dispatch for 8 units.
```

Expected: `{"vendor":"Pine Ridge","total":403.66,"quantity":14}`

Base (0/3 exact fields, Does not match JSON schema · 4.2 s generation):

```text
JSON Schema:

{
  "type": "object",
  "properties": {
    "vendor": {
      "type": "string",
      "required": "vendor"
    },
    "total": {
      "type": "number",
      "required": "total"
    },
    "
```

Round 2 (3/3 exact fields, Matches JSON schema · 3.1 s generation):

```text
{"vendor":"Pine Ridge","total":403.66,"quantity":14}
```
