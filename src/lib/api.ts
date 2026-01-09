import type { Employee, ClothingItem, CartItem, EmployeeApiResponse, ClothingApiResponse, ClothingVariant, OrderPayload } from './types';

export const fetchEmployeeData = async (code: string): Promise<Employee> => {
  console.log(`Fetching data for employee code: ${code}`);
  
  const url = 'https://apis.automy.global/entity/external/read/NDc5NDAxZjEtOTEwMS00NTFjLTg4MTQtYTJlMzk3ZDk1ZjE3?page=1&pageSize=100&orderColumn=nombre_de_colaborador&sortDirection=asc';
  
  const body = JSON.stringify([
    {
      "field": "codigo_de_empleado",
      "value": code.split('.')[0],
      "operator": "equal"
    }
  ]);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: body,
    });

    if (!response.ok) {
      throw new Error(`Error en la solicitud: ${response.statusText}`);
    }

    const data: EmployeeApiResponse = await response.json();

    if (data.items && data.items.length > 0) {
      const employeeData = data.items[0];
      return {
        id: employeeData.codigo_de_empleado,
        name: employeeData.nombre_de_colaborador,
        position: employeeData.sucursal,
        subCompany: employeeData.empresa === 'Genesis Empresarial' ? 'FGE' : employeeData.empresa,
        phone: employeeData.telefono_del_colaborador
      };
    } else {
      throw new Error('Código de empleado no encontrado.');
    }
  } catch (error) {
    console.error('Error fetching employee data:', error);
    if (error instanceof Error) {
        throw new Error(`No se pudo obtener la información del empleado: ${error.message}`);
    }
    throw new Error('Ocurrió un error desconocido al buscar al empleado.');
  }
};

type ClothingFilter = {
  itemType?: string;
  gender?: string;
}

export const fetchClothingOptions = async (employee: Employee): Promise<ClothingItem[]> => {
  console.log(`Fetching clothing for employee: ${employee.id}`);
  
  const url = 'https://apis.automy.global/entity/external/read/NGVlZDhkMTAtZjY2My00N2Q3LWI2ZGEtMDVmNTc1ODVlNDVi?page=1&pageSize=1000&orderColumn=tipo_de_articulo&sortDirection=asc';
  
  const filters = [];

  filters.push({
    "field": "empresa",
    "value": employee.subCompany === 'FGE' ? 'Genesis Empresarial' : employee.subCompany,
    "operator": "equal"
  });
  
  const body = JSON.stringify(filters);

  try {
      const response = await fetch(url, {
          method: 'POST',
          headers: {
              'Content-Type': 'application/json',
          },
          body: body,
      });

      if (!response.ok) {
          throw new Error(`Error fetching clothing options: ${response.statusText}`);
      }

      const data: ClothingApiResponse = await response.json();
      
      const activeItems = data.items.filter(item => String(item.isActive).toLowerCase() === "true");

      const itemMap = new Map<string, ClothingItem>();

      activeItems.forEach(item => {
        const itemGroupKey = `${item.nombre_de_articulo}-${item.genero}-${item.tipo_de_articulo}`;
        let existingItem = itemMap.get(itemGroupKey);
        
        if (!existingItem) {
          existingItem = {
            id: itemGroupKey.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase(),
            name: item.nombre_de_articulo,
            itemType: item.tipo_de_articulo,
            gender: item.genero,
            variants: [],
          };
          itemMap.set(itemGroupKey, existingItem);
        }

        existingItem.variants.push({
          id: item.sku || item.id,
          talla: item.talla_prenda,
          precio: parseFloat(item.precio),
          subsidio: parseFloat(item.subsidio)
        });
      });
      
      const clothingItems = Array.from(itemMap.values());
      
      clothingItems.forEach(item => {
        item.variants.sort((a,b) => (a.talla || '').localeCompare(b.talla || ''))
      });
      
      return clothingItems;

  } catch (error) {
      console.error('Error fetching clothing options:', error);
      if (error instanceof Error) {
          throw new Error(`No se pudo obtener las prendas: ${error.message}`);
      }
      throw new Error('Ocurrió un error desconocido al buscar prendas.');
  }
};

export const submitOrder = async (payload: OrderPayload): Promise<any> => {
  const url = 'https://webhooks.automy.global/v2/fire?token=SC9LZGNKd3hrRlFvbUgrbWFYNFdOcWt3OVArQ201THNRUjRvNmhkTXZzV3BsdXMzTGdjTUQ1OWlEZ2Jzb1dNc09FbU4xSEJJLy9ZandyL1ZnZHBvMjNVWEVncVFoY2pIUkcwM0NNZzN3ZWNiWm5HTjJMSEd4RTcwSUs1US90b3M3bU1aLzNkdU9nQ05QYVNjT0tUdFNkT2VVSkxoeHpkMGt0TXhDdzU5bGNBbDk3MHhDY1ZtbkZhVVFHS1hLK09OSlErNmtRRGp3azA3ZnlqTWVLekxsNkV5VTBjUnNueUZtY1RXWlMvK2J6K2Z4VUw4Yk9nMy9kdkxNM05vWDgwbQ';

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error('Error body:', errorBody);
      throw new Error(`Error en la solicitud: ${response.statusText}`);
    }
    
    const submissionResponse = await response.json();

    // Notification after successful order
    if (payload.employee_phone) {
        const itemNames = payload.tabla_despacho.map(item => `${item.cantidad_solicitada}x ${item.nombre_articulo} (${item.talla})`).join(', ');
        const trigger = 'https://api-global.yalochat.com/workflows/interpreter/v1/triggers/68c060fe470fed8909775c8f/webhook?token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJhVlpnVzZ6d2RwSm5sN2NUaXhabmdYOTFWRjFkQ2xPeSJ9.F6GEAsIy_ER_YLQy8nlf4jTRL94fVO106jif5bXqpkI';
        const body = {
            message: `¡Hola, ${payload.nombre_solicitante}! Tu pedido de uniformes (${itemNames}) fue registrado correctamente. Pronto recibirás una notificación cuando esté listo para que pases a recogerlo.`,
            submissionResponse: submissionResponse
        };
        await sendToYaloChat(payload.employee_phone, body, trigger);
    }

    return submissionResponse;
  } catch (error) {
    console.error('Error submitting order:', error);
    if (error instanceof Error) {
        throw new Error(`No se pudo enviar el pedido: ${error.message}`);
    }
    throw new Error('Ocurrió un error desconocido al enviar el pedido.');
  }
};

export const sendToYaloChat = async (phone: string, body: any, trigger: string): Promise<any> => {
    let finalPhoneNumber = phone.trim();
    if (!finalPhoneNumber.startsWith("502")) {
        finalPhoneNumber = `502${finalPhoneNumber}`;
    }

    const payload = {
        userId: finalPhoneNumber,
        data: {
            success: true,
            ...body
        }
    };

    console.log("Sending Yalo notification:", payload);

    try {
        const response = await fetch(trigger, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorBody = await response.text();
            console.error('Yalo notification error body:', errorBody);
            throw new Error(`Error en la solicitud a Yalo: ${response.statusText}`);
        }
        
        console.log("Yalo notification sent successfully.");
        return await response.json();
    } catch (error) {
        console.error('Error sending Yalo notification:', error);
        // No relanzamos el error para no afectar el flujo principal del pedido
    }
};
