# Skill Eval Harness

This repository has two separate evaluation layers:

1. **Static validation** deterministically checks every eval file and assertion without network access or model cost.
2. **Model evaluation** generates an answer and grades every assertion for selected skills. It uses external models and may incur cost.

A static validation result, changed-skill selection, dry-run plan, or existing result file is **not** evidence that a model evaluation ran. Only a `model_evaluation` result with `"executed": true` contains model scores.

## Requirements

- Node.js 18 or newer
- Git for changed-skill selection
- For real model runs only: `OPENAI_API_KEY`, `EVAL_GENERATOR_MODEL`, and `EVAL_JUDGE_MODEL`

No npm dependencies or install step are required.

## Static Validation

Run the tool tests and validate all eval files:

```bash
npm run evals:test
npm run evals:validate
```

Produce a machine-readable artifact:

```bash
npm run evals:validate -- \
  --format json \
  --output .eval-results/static-validation.json
```

The validator reads `evals/evals.schema.json` and checks:

- Every `skills/<name>/SKILL.md` has `evals/evals.json`.
- Root and case properties match the schema exactly.
- `skill_name` matches the skill directory.
- Case IDs are unique and contiguous from `1` in file order.
- Prompts, expected outputs, and assertions are non-empty and trimmed.
- Assertions are unique within a case after trimming and case folding.
- Fixture paths are unique, relative to the skill directory, traversal-safe, existing UTF-8 text files.

Static result shape:

```json
{
  "schema_version": 1,
  "kind": "static_validation",
  "status": "passed",
  "executed": true,
  "files_checked": 41,
  "cases_checked": 258,
  "assertions_checked": 1626,
  "fixtures_checked": 0,
  "errors": []
}
```

Here, `executed` means the static validator executed. The human output also prints `Model evaluation executed: no` to prevent the two layers from being confused. Counts are illustrative and change when evals are added.

## Changed-Skill Selection

Any added, copied, modified, or renamed path under `skills/<name>/` selects that skill. Changes outside `skills/` select no skills.

Inspect the selection without calling a model:

```bash
npm run evals:changed -- --base origin/main --head HEAD
```

The output has `kind: changed_skill_selection` and `model_evaluation_executed: false`.

## Model Evaluation

First inspect cost scope with a dry run:

```bash
npm run evals:model -- \
  --changed --base origin/main --head HEAD \
  --dry-run
```

The plan reports selected skills, cases, assertions, and API calls. Each case makes two calls: one generation and one judge call. A dry run has `kind: model_evaluation_plan`, `status: not_run`, and `executed: false`; it writes no result files.

Run changed skills with explicit model IDs:

```bash
OPENAI_API_KEY=... \
EVAL_GENERATOR_MODEL=<pinned-generator-model-id> \
EVAL_JUDGE_MODEL=<pinned-judge-model-id> \
npm run evals:model -- \
  --changed --base origin/main --head HEAD
```

For a targeted rerun:

```bash
npm run evals:model -- \
  --skills cro,pricing \
  --generator-model <pinned-generator-model-id> \
  --judge-model <pinned-judge-model-id>
```

Use pinned model snapshots where the provider offers them. Model grading is not deterministic in the same sense as schema validation; reproducibility comes from recording the git SHA, requested and resolved model IDs, prompts, outputs, assertion evidence, thresholds, and token usage.

The runner supplies `SKILL.md` and all Markdown files under `references/` to the generator. It does **not** supply `expected_output` or `assertions` until the separate judge call. Fixture content listed in `files` is supplied with the user prompt.

Evaluating every skill requires an explicit cost guard:

```bash
npm run evals:model -- --all --confirm-all --dry-run
```

Remove `--dry-run` only after reviewing the plan and configuring credentials and models.

## Failure Thresholds

Defaults:

| Setting | Default | Meaning |
|---|---:|---|
| `--min-case-score` / `EVAL_MIN_CASE_SCORE` | `0.80` | Minimum passed-assertion ratio for one case |
| `--min-skill-score` / `EVAL_MIN_SKILL_SCORE` | `0.85` | Minimum aggregate passed-assertion ratio for one skill |
| `--max-failed-cases` / `EVAL_MAX_FAILED_CASES` | `0` | Maximum below-threshold or errored cases in one skill |

A skill passes only when all three conditions hold:

- It has no API or result-format errors.
- Its aggregate assertion score meets `min_skill_score`.
- Its count of cases below `min_case_score` does not exceed `max_failed_cases`.

The run fails if any selected skill fails. API errors are never silently converted into skipped assertions or a successful run.

## Result Format

Real runs write a timestamped directory under `.eval-results/` by default:

- `summary.json`: run metadata, `executed`, selection, git SHA, models, thresholds, aggregate scores, failures, and total token usage.
- `results.jsonl`: one `model_evaluation_case` record per case with the generated output, assertion-level pass/fail, evidence, source/fixture SHA-256 digests, requested/resolved models, and usage. Partial usage is retained when a later stage fails.

Top-level model statuses:

| `status` | `executed` | Meaning |
|---|---:|---|
| `passed` | `true` | Calls completed and all skill thresholds passed |
| `failed` | `true` | Model evaluation was attempted, but a threshold, API, or result-format check failed |
| `blocked` | `false` | Static validation or required configuration prevented calls |
| `skipped` | `false` | The git diff selected no skills with evals |

Do not infer execution from a directory or filename. Read `summary.json` and require `kind == "model_evaluation"`, `executed == true`, and an expected terminal `status`.

## Adding an Eval

Add a case to `skills/<skill>/evals/evals.json`:

```json
{
  "id": 2,
  "prompt": "A realistic user request without grading hints",
  "expected_output": "A concise prose rubric describing the expected behavior.",
  "assertions": [
    "Produces the required artifact",
    "Explains the material tradeoff"
  ],
  "files": []
}
```

Follow these rules:

1. Use the next contiguous integer ID.
2. Write a prompt as a user would; do not leak rubric language into it.
3. Keep `expected_output` as judge context, not an exact string match.
4. Make each assertion atomic, observable in the final response, and independently gradable. Avoid vague criteria such as "is good" or compound assertions that hide partial failures.
5. Put input fixtures under the skill directory and list paths relative to that directory. Fixtures must be committed UTF-8 text files.
6. Run `npm run evals:test` and `npm run evals:validate`.
7. Preview the changed-skill model plan, then run the paid eval manually when credentials and budget are available.

## CI Policy

`.github/workflows/validate-evals.yml` runs tests and full static validation on ordinary pull requests and pushes. It has no model credentials and must pass without secrets.

`.github/workflows/model-evals.yml` is manual (`workflow_dispatch`) and evaluates only skills changed from `base_ref`. It has no all-skills or arbitrary-skill override. Configure these repository settings before running it:

- Secret: `OPENAI_API_KEY`
- Variable: `EVAL_GENERATOR_MODEL`
- Variable: `EVAL_JUDGE_MODEL`

Missing configuration produces a `blocked` result with `executed: false`; it cannot masquerade as a completed evaluation.
