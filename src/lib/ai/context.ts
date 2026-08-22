import { ChatContext, Annotation } from './types';

/**
 * Sanitizes the editor workspace context sent to the LLM.
 * Avoids sending huge payloads of taxpayer JSON or excessive annotation lists
 * when not requested, optimizing prompt size and performance.
 */
export function sanitizeContext(context: ChatContext, userMessage: string): ChatContext {
  const query = userMessage.toLowerCase();
  const sanitized: ChatContext = {
    template: context.template,
  };

  // 1. Handle Selected Annotation (always include if present, as it is highly specific and small)
  if (context.selectedAnnotation) {
    sanitized.selectedAnnotation = context.selectedAnnotation;
  }

  // 2. Handle Annotations Array
  if (context.annotations && context.annotations.length > 0) {
    // If the query asks for a review, list, code generation, or analysis of all annotations, send everything
    const needsAllAnnotations = 
      query.includes('review') || 
      query.includes('all') || 
      query.includes('code') || 
      query.includes('python') || 
      query.includes('typescript') || 
      query.includes('reportlab') || 
      query.includes('pdf-lib') || 
      query.includes('list') || 
      query.includes('missing') ||
      query.includes('annotations');

    if (needsAllAnnotations) {
      sanitized.annotations = context.annotations;
    } else {
      // Send a simplified version of annotations (labels, IDs, paths, formats) without coordinates
      // to keep context window small but informative
      sanitized.annotations = context.annotations.map((ann: Annotation) => ({
        id: ann.id,
        label: ann.label,
        pageNumber: ann.pageNumber,
        binding: ann.binding,
        formatting: {
          type: ann.formatting.type,
          case: ann.formatting.case,
          combSpacing: ann.formatting.combSpacing,
        },
      } as Annotation));
    }
  }

  // 3. Handle Taxpayer JSON Data
  if (context.jsonData) {
    const needsJsonData = 
      query.includes('json') || 
      query.includes('payload') || 
      query.includes('data') || 
      query.includes('path') || 
      query.includes('bind') || 
      query.includes('ssn') || 
      query.includes('ein') || 
      query.includes('wages') || 
      query.includes('taxpayer') || 
      query.includes('correct') ||
      query.includes('wrong');

    if (needsJsonData) {
      sanitized.jsonData = context.jsonData;
    } else {
      // Send only the structure of the JSON keys to let the AI know what paths are available
      // without sending all the values.
      sanitized.jsonData = getJsonSchemaSkeleton(context.jsonData);
    }
  }

  return sanitized;
}

/**
 * Creates a skeleton of the JSON object, replacing actual values with their types,
 * preserving structure while protecting data privacy and reducing token usage.
 */
function getJsonSchemaSkeleton(obj: unknown): unknown {
  if (obj === null || obj === undefined) return null;
  if (Array.isArray(obj)) {
    return obj.slice(0, 1).map((item: unknown) => {
      if (typeof item === 'object' && item !== null) {
        return getJsonSchemaSkeleton(item);
      }
      return typeof item;
    });
  }
  if (typeof obj === 'object') {
    const skeleton: Record<string, unknown> = {};
    const record = obj as Record<string, unknown>;
    for (const key of Object.keys(record)) {
      const val = record[key];
      if (typeof val === 'object' && val !== null) {
        skeleton[key] = getJsonSchemaSkeleton(val);
      } else {
        skeleton[key] = typeof val;
      }
    }
    return skeleton;
  }
  return typeof obj;
}
