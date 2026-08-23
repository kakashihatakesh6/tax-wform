export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CombSpacing {
  enabled: boolean;
  charCount: number;
}

export interface Formatting {
  type: 'text' | 'number' | 'currency' | 'date' | 'boolean' | 'ssn' | 'ein';
  align?: 'left' | 'center' | 'right';
  fontSize?: number;
  fontFamily?: string;
  case?: 'upper' | 'lower' | 'none';
  dateFormat?: string;
  roundToWholeNumber?: boolean;
  combSpacing?: CombSpacing;
}

export interface Binding {
  path: string;
  defaultValue?: string;
}

export interface Annotation {
  id: string;
  label: string;
  pageNumber: number;
  bounds: Bounds;
  binding: Binding;
  formatting: Formatting;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatContext {
  template?: string;
  annotations?: Annotation[];
  jsonData?: unknown;
  selectedAnnotation?: Annotation | null;
}

export interface ChatbotAction {
  action: 'ADD_ANNOTATIONS' | 'UPDATE_ANNOTATION' | 'DELETE_ANNOTATION' | 'UPDATE_JSON_DATA';
  data: unknown;
}
