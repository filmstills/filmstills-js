// Generates src/types.ts from openapi.json.
//
// node scripts/generate.mjs            rewrite the file
// node scripts/generate.mjs --check    fail when it is out of date
// node scripts/generate.mjs --fetch    download the live API description first
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const SPEC = new URL('../openapi.json', import.meta.url);
const OUT = new URL('../src/types.ts', import.meta.url);
const SPEC_URL = 'https://filmstills.io/docs/api/openapi.json';

if (process.argv.includes('--fetch')) {
    const response = await fetch(SPEC_URL, { headers: { 'User-Agent': 'filmstills-js-codegen' } });
    if (!response.ok) throw new Error(`${SPEC_URL} answered ${response.status}`);
    writeFileSync(SPEC, JSON.stringify(await response.json(), null, 2) + '\n');
}

const spec = JSON.parse(readFileSync(SPEC, 'utf8'));
const union = (values) => values.map((value) => JSON.stringify(value)).join(' | ');
const comment = (text, pad) => (text ? `${pad}/** ${text.replaceAll('*/', '* /')} */\n` : '');

function type(schema, pad) {
    if (schema.$ref) return schema.$ref.split('/').pop();
    if (schema.anyOf) return schema.anyOf.map((item) => type(item, pad)).join(' | ');
    return [schema.type].flat().map((kind) => one(kind, schema, pad)).join(' | ');
}

function one(kind, schema, pad) {
    if (kind === 'string' && schema.enum) {
        // The API may add values at any time, so an enum in an answer stays open.
        return `${union(schema.enum.filter((value) => value !== null))} | (string & {})`;
    }
    if (kind === 'array') return `Array<${type(schema.items, pad)}>`;
    if (kind === 'object') return schema.properties ? object(schema, pad) : 'Record<string, unknown>';
    return { integer: 'number', number: 'number', boolean: 'boolean', string: 'string', null: 'null' }[kind];
}

function object(schema, pad) {
    const inner = pad + '    ';
    const required = new Set(schema.required ?? []);
    const fields = Object.entries(schema.properties).map(
        ([name, value]) => `${comment(value.description, inner)}${inner}${name}${required.has(name) ? '' : '?'}: ${type(value, inner)};\n`,
    );
    return `{\n${fields.join('')}${pad}}`;
}

/** Query parameters or body fields as a type of options; renamed: API name -> our name. */
function options(name, fields) {
    const lines = fields.map(([field, schema, text]) => {
        const kind = field === 'color'
            ? 'string | readonly string[]'
            : schema.enum ? union(schema.enum) : type(schema, '    ');
        return `${comment(text, '    ')}    ${field}?: ${kind} | undefined;\n`;
    });
    return `export interface ${name} {\n${lines.join('')}}`;
}

const query = (path, skip = []) => spec.paths[path].get.parameters
    .filter((parameter) => parameter.in === 'query' && !skip.includes(parameter.name))
    .map((parameter) => [parameter.name, parameter.schema, parameter.description]);
const body = (path, method, skip = []) => Object.entries(
    spec.paths[path][method].requestBody.content['application/json'].schema.properties,
).filter(([name]) => !skip.includes(name)).map(([name, schema]) => [name, schema, schema.description]);

const parts = [
    '// Types of the filmstills API. Generated from openapi.json by scripts/generate.mjs: do not edit.',
    `export const API_VERSION = ${JSON.stringify(spec.info.version)};`,
    options('SearchOptions', query('/search', ['q'])),
    options('ImageSearchOptions', body('/search/image', 'post', ['url'])),
    options('LinesOptions', query('/lines', ['q'])),
    options('SimilarOptions', query('/frames/{id}/similar')),
    options('FrameOptions', query('/frames/{id}')),
    options('ClipOptions', body('/frames/{id}/clips', 'post')),
    options('FilmsOptions', query('/films')),
    options('FilmFramesOptions', query('/films/{slug}/frames')),
    options('SavedOptions', query('/saved')),
    ...Object.entries(spec.components.schemas)
        .filter(([name]) => name !== 'Error')
        .map(([name, schema]) => `${comment(schema.description, '')}export interface ${name} ${object(schema, '')}`),
];
const text = parts.join('\n\n') + '\n';

if (!existsSync(OUT) || readFileSync(OUT, 'utf8') !== text) {
    if (process.argv.includes('--check')) {
        console.error('src/types.ts is out of date: run npm run generate');
        process.exit(1);
    }
    writeFileSync(OUT, text);
    console.log('wrote src/types.ts');
}
