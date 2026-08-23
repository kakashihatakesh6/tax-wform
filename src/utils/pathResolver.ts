/**
 * Safely resolves a nested lodash-style path (e.g. "taxpayer.w2s[0].employer.ein") from an object.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function resolvePath(obj: any, path: string): any {
  if (!path || !obj) return undefined;
  
  // Normalize bracket notation to dot notation: taxpayer.w2s[0] -> taxpayer.w2s.0
  const normalizedPath = path
    .replace(/\[['"]?(\w+)['"]?\]/g, '.$1')
    .replace(/^\./, '');
    
  const parts = normalizedPath.split('.');
  
  return parts.reduce((acc, part) => {
    if (acc === null || acc === undefined) return undefined;
    return acc[part];
  }, obj);
}

export interface SchemaPath {
  path: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  value: any;
  type: string;
}

/**
 * Recursively traverses a JSON object and extracts all leaf node paths with metadata.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function extractPaths(obj: any, currentPath = ''): SchemaPath[] {
  if (obj === null || obj === undefined) return [];

  const paths: SchemaPath[] = [];

  if (Array.isArray(obj)) {
    obj.forEach((item, index) => {
      const arrayPath = `${currentPath}[${index}]`;
      if (typeof item === 'object' && item !== null) {
        paths.push(...extractPaths(item, arrayPath));
      } else {
        paths.push({
          path: arrayPath,
          value: item,
          type: typeof item,
        });
      }
    });
  } else if (typeof obj === 'object') {
    Object.keys(obj).forEach((key) => {
      const propPath = currentPath ? `${currentPath}.${key}` : key;
      const value = obj[key];
      if (typeof value === 'object' && value !== null) {
        paths.push(...extractPaths(value, propPath));
      } else {
        paths.push({
          path: propPath,
          value,
          type: typeof value,
        });
      }
    });
  } else {
    paths.push({
      path: currentPath,
      value: obj,
      type: typeof obj,
    });
  }

  return paths;
}

/**
 * Safely sets a value at a nested lodash-style path (e.g. "taxpayer.w2s[0].employer.ein" or "taxpayer.signature") inside an object.
 * Mutates/creates structures as necessary and returns a new object to avoid mutation issues in React.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function setPath(obj: any, path: string, value: any): any {
  if (!path) return obj;
  
  // Clone to avoid mutations
  const clone = JSON.parse(JSON.stringify(obj || {}));
  
  // Normalize bracket notation to dot notation: taxpayer.w2s[0] -> taxpayer.w2s.0
  const normalizedPath = path
    .replace(/\[['"]?(\w+)['"]?\]/g, '.$1')
    .replace(/^\./, '');
    
  const parts = normalizedPath.split('.');
  let current = clone;
  
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    
    // Check if next part is an array index
    const isNextNumber = i < parts.length - 1 && !isNaN(Number(parts[i + 1]));
    
    if (i === parts.length - 1) {
      current[part] = value;
    } else {
      if (current[part] === undefined || current[part] === null || typeof current[part] !== 'object') {
        current[part] = isNextNumber ? [] : {};
      }
      current = current[part];
    }
  }
  
  return clone;
}

