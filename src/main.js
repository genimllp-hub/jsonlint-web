import { validate, parse, lineColumn } from "@jsonlint/core";
import "./style.css";

const input = document.querySelector("#json-input");
const summary = document.querySelector("#result-summary");
const diagnostics = document.querySelector("#diagnostics");
const duration = document.querySelector("#duration");
const charCount = document.querySelector("#char-count");
const editorMessage = document.querySelector("#editor-message");
const mode = document.querySelector("#mode-select");
const duplicateKeys = document.querySelector("#duplicate-select");
const indent = document.querySelector("#indent-select");
const depth = document.querySelector("#depth-input");
let debounce;
let lastResult = null;

const options = () => ({
  mode: mode.value,
  duplicateKeys: duplicateKeys.value,
  maxDepth: Number(depth.value) || 512,
});

function showSummary(kind, title, detail) {
  summary.className = `result-summary ${kind}`;
  summary.replaceChildren();
  const icon = document.createElement("span");
  icon.className = "summary-icon";
  icon.textContent = kind === "valid" ? "✓" : kind === "invalid" ? "!" : kind === "warning" ? "!" : "⌁";
  const text = document.createElement("span");
  const strong = document.createElement("strong");
  strong.textContent = title;
  const small = document.createElement("small");
  small.textContent = detail;
  text.append(strong, small);
  summary.append(icon, text);
}

function addDiagnostic(diagnostic, source) {
  const location = lineColumn(source, diagnostic.start);
  const item = document.createElement("article");
  item.className = `diagnostic ${diagnostic.severity}`;
  const head = document.createElement("div");
  head.className = "diagnostic-head";
  const code = document.createElement("span");
  code.className = "diagnostic-code";
  code.textContent = diagnostic.code;
  const severity = document.createElement("span");
  severity.className = "severity-label";
  severity.textContent = diagnostic.severity;
  head.append(code, severity);
  const message = document.createElement("p");
  message.className = "diagnostic-message";
  message.textContent = diagnostic.message;
  const position = document.createElement("p");
  position.className = "diagnostic-location";
  position.textContent = `Line ${location.line}, column ${location.column}`;
  item.append(head, message, position);

  if (diagnostic.related) {
    const related = lineColumn(source, diagnostic.related.start);
    const first = document.createElement("p");
    first.className = "diagnostic-related";
    first.textContent = `First occurrence: line ${related.line}, column ${related.column}`;
    item.append(first);
  }
  if (diagnostic.hint) {
    const hint = document.createElement("p");
    hint.className = "diagnostic-hint";
    hint.textContent = diagnostic.hint;
    item.append(hint);
  }
  diagnostics.append(item);
}

function runValidation() {
  const source = input.value;
  charCount.textContent = `${source.length.toLocaleString()} characters`;
  diagnostics.replaceChildren();
  duration.textContent = "";
  lastResult = null;
  if (!source.trim()) {
    showSummary("idle", "Ready to validate", "Enter JSON to see results");
    return;
  }

  const start = performance.now();
  try {
    const result = validate(source, options());
    const elapsed = performance.now() - start;
    lastResult = result;
    duration.textContent = `${elapsed.toFixed(1)} ms`;
    result.diagnostics.forEach((diagnostic) => addDiagnostic(diagnostic, source));
    const errors = result.diagnostics.filter((item) => item.severity === "error").length;
    const warnings = result.diagnostics.length - errors;

    if (result.ok && warnings) {
      showSummary("warning", "Valid with warnings", `${warnings} warning${warnings === 1 ? "" : "s"} found`);
    } else if (result.ok) {
      showSummary("valid", "Valid JSON", "No errors found");
    } else {
      showSummary("invalid", "Invalid JSON", `${errors} error${errors === 1 ? "" : "s"}${warnings ? `, ${warnings} warning${warnings === 1 ? "" : "s"}` : ""} found`);
    }
  } catch (error) {
    showSummary("invalid", "Validation failed", error instanceof Error ? error.message : "Unexpected validation error");
  }
}

function scheduleValidation() {
  clearTimeout(debounce);
  debounce = setTimeout(runValidation, 250);
}

function getFormatted() {
  if (!input.value.trim()) throw new Error("Enter JSON before formatting.");
  if (!lastResult || !lastResult.ok) runValidation();
  if (!lastResult?.ok) throw new Error("Fix the JSON errors before formatting.");
  const value = parse(input.value, options());
  const spacing = indent.value === "tab" ? "\t" : Number(indent.value);
  return JSON.stringify(value, null, spacing);
}

function formatInput(minified = false) {
  try {
    if (minified) {
      if (!input.value.trim()) throw new Error("Enter JSON before minifying.");
      if (!lastResult || !lastResult.ok) runValidation();
      if (!lastResult?.ok) throw new Error("Fix the JSON errors before minifying.");
      input.value = JSON.stringify(parse(input.value, options()));
    } else {
      input.value = getFormatted();
    }
    editorMessage.textContent = minified ? "Minified" : "Formatted";
    runValidation();
  } catch (error) {
    editorMessage.textContent = error instanceof Error ? error.message : "Could not format input.";
  }
}

input.addEventListener("input", scheduleValidation);
for (const control of [mode, duplicateKeys, depth]) control.addEventListener("change", runValidation);
depth.addEventListener("input", runValidation);
document.querySelector("#format-button").addEventListener("click", () => formatInput());
document.querySelector("#minify-button").addEventListener("click", () => formatInput(true));
document.querySelector("#copy-button").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(getFormatted());
    editorMessage.textContent = "Formatted JSON copied";
  } catch (error) {
    editorMessage.textContent = error instanceof Error ? error.message : "Could not access clipboard.";
  }
});
document.querySelector("#clear-button").addEventListener("click", () => {
  input.value = "";
  editorMessage.textContent = "";
  runValidation();
  input.focus();
});
document.querySelector("#sample-button").addEventListener("click", () => {
  input.value = `{
  "name": "JSONLint",
  "features": ["validate", "format", "minify"],
  "private": true,
  "settings": {
    "syntax": "strict",
    "maxDepth": 512
  }
}`;
  editorMessage.textContent = "";
  runValidation();
});
document.querySelector("#file-input").addEventListener("change", async (event) => {
  const [file] = event.target.files ?? [];
  if (!file) return;
  try {
    input.value = await file.text();
    editorMessage.textContent = `Opened ${file.name}`;
    runValidation();
  } catch (error) {
    editorMessage.textContent = error instanceof Error ? `Could not read file: ${error.message}` : "Could not read file.";
  }
  event.target.value = "";
});
document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    event.preventDefault();
    clearTimeout(debounce);
    runValidation();
  }
});

runValidation();
