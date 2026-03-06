import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const workspaceRequire = createRequire(
  '/Users/shashank/Desktop/184/hw4b/team09-SkillScan/resume/package.json',
);
const typescript = workspaceRequire('typescript');

export function transpileTypeScript(source, filePath) {
  return typescript.transpileModule(source, {
    compilerOptions: {
      module: typescript.ModuleKind.CommonJS,
      target: typescript.ScriptTarget.ES2020,
      jsx: typescript.JsxEmit.React,
      esModuleInterop: true,
    },
    fileName: filePath,
  }).outputText;
}

export function loadTsModule(filePath, { stubs = {} } = {}) {
  const absolutePath = path.resolve(filePath);
  const source = fs.readFileSync(absolutePath, 'utf8');
  const compiled = transpileTypeScript(source, absolutePath);

  const module = { exports: {} };
  const dirname = path.dirname(absolutePath);

  const customRequire = (specifier) => {
    if (specifier in stubs) {
      return stubs[specifier];
    }
    if (specifier.startsWith('.')) {
      const resolved = path.resolve(dirname, specifier);
      return loadTsModule(resolved.endsWith('.ts') || resolved.endsWith('.tsx') ? resolved : `${resolved}.ts`, {
        stubs,
      });
    }
    return workspaceRequire(specifier);
  };

  const context = vm.createContext({
    module,
    exports: module.exports,
    require: customRequire,
    __dirname: dirname,
    __filename: absolutePath,
    console,
    process,
    setTimeout,
    clearTimeout,
  });

  const script = new vm.Script(
    `(function (exports, require, module, __filename, __dirname) { ${compiled}\n})`,
    { filename: absolutePath },
  );

  script.runInContext(context)(
    module.exports,
    customRequire,
    module,
    absolutePath,
    dirname,
  );

  return module.exports;
}
