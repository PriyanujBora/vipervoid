import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core';
import release from '@jitl/quickjs-wasmfile-release-sync';

const interpreter = newQuickJSWASMModuleFromVariant(release);

export async function evalQuickJsSnippet(code) {
  let runtime;
  let vm;
  const output = [];
  try {
    const quickJs = await interpreter;
    runtime = quickJs.newRuntime();
    runtime.setMemoryLimit(24 * 1024 * 1024);
    runtime.setMaxStackSize(512 * 1024);
    const deadline = performance.now() + 1800;
    runtime.setInterruptHandler(() => performance.now() >= deadline);
    vm = runtime.newContext();
    const write = vm.newFunction('write', message => {
      if (output.length < 500) output.push(vm.getString(message).slice(0, 10000));
    });
    vm.setProp(vm.global, '__write', write);
    write.dispose();
    const prelude = vm.evalCode(
      'const describe = value => {\n' +
      '  if (typeof value === "string") return value;\n' +
      '  if (typeof value === "bigint") return String(value) + "n";\n' +
      '  if (value instanceof Error) return value.name + ": " + value.message;\n' +
      '  try { return JSON.stringify(value) ?? String(value); } catch { return "[unserializable value]"; }\n' +
      '};\n' +
      'globalThis.console = Object.fromEntries(["log", "info", "warn", "error", "debug", "table"].map(level => [level, (...args) => __write(level + ": " + args.map(describe).join(" "))]));\n',
      'console.js',
    );
    vm.unwrapResult(prelude).dispose();
    const result = vm.evalCode('(async () => {\n' + code + '\n})().then(value => value === undefined ? "" : describe(value));', 'snippet.js');
    const promise = vm.unwrapResult(result);
    try {
      const jobs = runtime.executePendingJobs();
      if (jobs.error) vm.unwrapResult(jobs);
      const state = vm.getPromiseState(promise);
      if (state.type === 'pending') throw new Error('The snippet is waiting for an unresolved promise.');
      if (state.type === 'rejected') {
        try {
          const fail = vm.dump(state.error);
          throw new Error(typeof fail === 'object' ? (fail?.message ?? JSON.stringify(fail)) : String(fail));
        } finally {
          state.error.dispose();
        }
      }
      try {
        const value = vm.getString(state.value);
        if (value) output.push('Result: ' + value.slice(0, 10000));
      } finally {
        state.value.dispose();
      }
    } finally {
      promise.dispose();
    }
  } catch (error) {
    output.push('Error: ' + (error.message || String(error)));
  } finally {
    vm?.dispose();
    runtime?.dispose();
  }
  return output.join('\n').slice(0, 250000) || 'Finished with no console output.';
}
