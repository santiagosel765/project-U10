export interface Employee {
  id: string;
  name: string;
  position: string;
  subCompany: string;
  phone: string;
}

export interface ClothingVariant {
  id: string; // SKU or unique ID for the variant
  talla: string;
  precio: number;
  subsidio: number;
}

export interface ClothingItem {
  id: string; // Represents the article name, used as a key
  name: string;
  itemType: string;
  gender: string;
  variants: ClothingVariant[];
}

export interface CartItem {
  id: string; // Unique ID for cart: e.g., {clothingId}-{variantId}
  clothingItemId: string; // To find original ClothingItem
  variantId: string; // To find original variant
  name: string;
  talla: string;
  precioFinal: number;
  quantity: number;
}


// Raw API response for a single employee
export interface RawEmployee {
  id: string;
  isActive: boolean;
  userCreator: null;
  userModifier: null;
  created: string;
  updated: string;
  nombre_de_colaborador: string;
  codigo_de_empleado: string;
  sucursal: string;
  estado: string;
  empresa: string;
  telefono_del_colaborador: string;
}

// Full API response structure for employees
export interface EmployeeApiResponse {
  items: RawEmployee[];
  totalCount: number;
}

// Raw API response for a single clothing item from the new API
export interface RawClothingItem {
    id: string;
    isActive: boolean;
    userCreator: string | null;
    userModifier: string | null;
    created: string;
    updated: string;
    empresa_aliada: string;
    tipo_de_articulo: string;
    genero: string;
    nombre_de_articulo: string;
    talla_prenda: string;
    sku: string;
    precio: string;
    subsidio: string;
    stock: string;
    stock_disponible: string;
}

// Full API response for clothing items
export interface ClothingApiResponse {
    items: RawClothingItem[];
    totalCount: number;
}

export interface OrderPayload {
  nombre_solicitante: string;
  centro_trabajo: string;
  codigo_empleado: string;
  tipo_pedido: string;
  tabla_despacho: OrderItemPayload[];
  employee_phone?: string;
}

export interface OrderItemPayload {
  nombre_articulo: string;
  subsidio_genesis: string;
  tipo_articulo: string;
  genero_articulo: string;
  cantidad_solicitada: string;
  sku: string;
  precio_colaborador: string;
  talla: string;
  cantidad_despachada: string;
}
