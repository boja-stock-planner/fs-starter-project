export function moduleFiles(name, symbol) {
  const directory = `src/modules/${name}`;
  return {
    [`${directory}/${name}.routes.js`]: `import { Router } from 'express';\nimport { HttpError } from '../../shared/httpError.js';\n\nconst NOT_IMPLEMENTED_STATUS = 501;\n\nexport function ${symbol}Routes() {\n  const router = Router();\n  router.all('/', () => { throw new HttpError(NOT_IMPLEMENTED_STATUS, 'NOT_IMPLEMENTED', 'Fitur ini belum dibuat.'); });\n  return router;\n}\n`,
    [`${directory}/${name}.schema.js`]: `import Joi from 'joi';\n\nexport const ${symbol}Schema = Joi.object({});\n`,
    [`${directory}/${name}.rules.js`]: 'export {};\n',
    [`${directory}/${name}.service.js`]: 'export {};\n',
    [`${directory}/${name}.repo.js`]: 'export {};\n',
    [`${directory}/${name}.test.js`]: `import { describe, it } from 'vitest';\n\ndescribe('${name}', () => {\n  it.todo('Menambahkan tes ${name}');\n});\n`,
  };
}
