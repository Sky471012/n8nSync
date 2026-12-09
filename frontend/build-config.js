const fs = require('node:fs');
const path = require('node:path');

function readLocalEnv() {
    const envPath = path.join(__dirname, '.env');
    if (!fs.existsSync(envPath)) {
        return {};
    }

    return Object.fromEntries(
        fs.readFileSync(envPath, 'utf8')
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter((line) => line && !line.startsWith('#'))
            .map((line) => {
                const separator = line.indexOf('=');
                if (separator < 0) {
                    return null;
                }

                const key = line.slice(0, separator).trim();
                let value = line.slice(separator + 1).trim();
                if ((value.startsWith('"') && value.endsWith('"')) ||
                    (value.startsWith("'") && value.endsWith("'"))) {
                    value = value.slice(1, -1);
                }
                return [key, value];
            })
            .filter(Boolean)
    );
}

const localEnv = readLocalEnv();
const getEnv = (name) => Object.prototype.hasOwnProperty.call(process.env, name)
    ? process.env[name]
    : localEnv[name];

function requireValue(name) {
    const value = getEnv(name);
    if (!value) {
        throw new Error(`Missing required frontend environment variable: ${name}`);
    }
    return value;
}

function requireHttpUrl(name) {
    const value = requireValue(name).replace(/\/+$/, '');
    let parsed;
    try {
        parsed = new URL(value);
    } catch {
        throw new Error(`${name} must be a valid absolute URL`);
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error(`${name} must use http or https`);
    }
    return value;
}

const config = {
    apiBaseUrl: requireHttpUrl('N8NSYNC_API_BASE_URL'),
    frontendBaseUrl: requireHttpUrl('N8NSYNC_FRONTEND_BASE_URL'),
    turnstileSiteKey: requireValue('TURNSTILE_SITE_KEY')
};

const outputPath = path.join(__dirname, 'assets', 'js', 'runtime-config.js');
const output = [
    '(() => {',
    `    const config = ${JSON.stringify(config)};`,
    '    config.apiUrl = (path) => `${config.apiBaseUrl}/${String(path).replace(/^\\/+/, "")}`;',
    '    config.frontendUrl = (path) => `${config.frontendBaseUrl}/${String(path).replace(/^\\/+/, "")}`;',
    '    window.N8NSYNC_CONFIG = Object.freeze(config);',
    '})();',
    ''
].join('\n');

fs.writeFileSync(outputPath, output, 'utf8');
console.log(`Generated ${path.relative(__dirname, outputPath)}`);
