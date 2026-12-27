export interface Product {
  id: number;
  name: string;
  price: number;
  createdAt: string;
}

export interface ProductRequest {
  name: string;
  price: number;
}

/** Estructura de error devuelta por ProductExceptionHandler del backend. */
export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  details?: Record<string, string> | null;
}
