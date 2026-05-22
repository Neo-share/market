export type JsonPrimitive = string | number | boolean | null
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue }

export interface ApiErrorShape {
  code: string
  message: string
  details?: JsonValue
}
