export function featureFiles(name, symbol, component) {
  const directory = `src/features/${name}`;
  return {
    [`${directory}/${component}Page.jsx`]: `import { PageHeader } from '../../shared/ui/PageHeader.jsx';\n\nexport function ${component}Page() {\n  return <PageHeader eyebrow="${component}" title="${component}" />;\n}\n`,
    [`${directory}/${symbol}Api.js`]: `import { useQuery } from '@tanstack/react-query';\nimport { httpClient } from '../../shared/api/httpClient.js';\n\nexport function use${component}() {\n  return useQuery({ queryKey: ['${name}'], queryFn: async () => (await httpClient.get('/${name}')).data.data });\n}\n`,
    [`${directory}/${name}.copy.js`]: `export const ${name.replace(/-/g, '_').toUpperCase()}_COPY = { title: '${component}' };\n`,
    [`${directory}/${name}.mocks.js`]: `import { http, HttpResponse } from 'msw';\n\nexport const ${symbol}Mocks = [http.get('/api/v1/${name}', () => HttpResponse.json({ data: [] }))];\n`,
    [`${directory}/${component}Page.test.jsx`]: `import { describe, it } from 'vitest';\n\ndescribe('${component}', () => { it.todo('Menambahkan tes ${name}'); });\n`,
  };
}
