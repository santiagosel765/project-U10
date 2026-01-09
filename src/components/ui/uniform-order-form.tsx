"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import type {
	Employee,
	ClothingItem,
	CartItem,
	OrderPayload,
	OrderItemPayload,
} from "@/lib/types";
import {
	fetchEmployeeData,
	fetchClothingOptions,
	submitOrder,
} from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
	TableFooter,
} from "@/components/ui/table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import {
	Loader2,
	User,
	Briefcase,
	Building2,
	ShoppingCart,
	PlusCircle,
	Trash2,
	Shirt,
	AlertCircle,
	Send,
} from "lucide-react";

type SelectedSizeMap = { [clothingItemId: string]: string };
type SelectedQuantityMap = { [clothingItemId: string]: number };

interface UniformOrderFormProps {
	employeeIdParam?: string;
	phoneParam?: string;
}

export default function UniformOrderForm({
	employeeIdParam,
	phoneParam,
}: UniformOrderFormProps) {
	const [employee, setEmployee] = useState<Employee | null>(null);
	const [phoneFromUrl, setPhoneFromUrl] = useState<string | null>(null);
	const [allClothing, setAllClothing] = useState<ClothingItem[]>([]);
	const [cart, setCart] = useState<CartItem[]>([]);

	const [itemTypes, setItemTypes] = useState<string[]>([]);
	const [selectedItemType, setSelectedItemType] = useState<string>("");
	const [genders, setGenders] = useState<string[]>([]);
	const [selectedGender, setSelectedGender] = useState<string>("");

	const [filteredClothing, setFilteredClothing] = useState<ClothingItem[]>([]);
	const [selectedSizes, setSelectedSizes] = useState<SelectedSizeMap>({});
	const [selectedQuantities, setSelectedQuantities] =
		useState<SelectedQuantityMap>({});

	const [isLookingUpEmployee, setIsLookingUpEmployee] = useState(false);
	const [isFetchingClothing, setIsFetchingClothing] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const { toast } = useToast();

	useEffect(() => {
		const processUrlParams = async () => {
			if (employeeIdParam) {
				setIsLookingUpEmployee(true);
				setError(null);
				try {
					let decodedCode = "";
					// The URL param seems to be encoded with a trailing '¿'
					if (employeeIdParam.endsWith("¿")) {
						// The actual value is base64 encoded
						const base64Part = employeeIdParam.slice(0, -1);
						decodedCode = atob(base64Part);
					} else {
						// Fallback or error if the format is unexpected.
						throw new Error("Parámetro de empleado inválido.");
					}

					const employeeData = await fetchEmployeeData(decodedCode);
					setEmployee(employeeData);
				} catch (e: any) {
					setError(
						e.message ||
							"El código de empleado en la URL no es válido o está mal formado."
					);
					console.error("Error processing employee code from URL:", e);
				} finally {
					setIsLookingUpEmployee(false);
				}
			} else {
				setError("Acceso no autorizado. Código de empleado no proporcionado.");
			}

			if (phoneParam) {
				try {
					if (phoneParam.endsWith("¿")) {
						const base64Part = phoneParam.slice(0, -1);
						const decodedPhone = atob(base64Part);
						setPhoneFromUrl(decodedPhone);
					} else {
						throw new Error("Parámetro de teléfono inválido.");
					}
				} catch (e: any) {
					// This error is less critical, so we can just log it.
					console.error("Error decoding phone from URL:", e.message);
				}
			}
		};

		processUrlParams();
	}, [employeeIdParam, phoneParam]);

	useEffect(() => {
		const getClothing = async () => {
			if (employee) {
				setIsFetchingClothing(true);
				setAllClothing([]);
				setItemTypes([]);
				setSelectedItemType("");
				setGenders([]);
				setSelectedGender("");
				setFilteredClothing([]);
				setSelectedSizes({});
				setSelectedQuantities({});
				try {
					const options = await fetchClothingOptions(employee);
					setAllClothing(options);
					const types = [...new Set(options.map((item) => item.itemType))];
					setItemTypes(types);
				} catch (err: any) {
					setError(err.message);
				} finally {
					setIsFetchingClothing(false);
				}
			}
		};
		getClothing();
	}, [employee]);

	useEffect(() => {
		const getGenders = async () => {
			if (selectedItemType && employee) {
				setIsFetchingClothing(true);
				setGenders([]);
				setSelectedGender("");
				setFilteredClothing([]);
				try {
					const clothingForType = allClothing.filter(
						(item) => item.itemType === selectedItemType
					);
					const availableGenders = [
						...new Set(clothingForType.map((item) => item.gender)),
					];
					setGenders(availableGenders);
					if (availableGenders.length === 1) {
						setSelectedGender(availableGenders[0]);
					}
				} catch (err: any) {
					setError(err.message);
				} finally {
					setIsFetchingClothing(false);
				}
			} else {
				setGenders([]);
				setSelectedGender("");
				setFilteredClothing([]);
			}
		};
		getGenders();
	}, [selectedItemType, allClothing]);

	useEffect(() => {
		const getFilteredClothing = async () => {
			if (selectedItemType && selectedGender && employee) {
				setIsFetchingClothing(true);
				setFilteredClothing([]);
				try {
					const filtered = allClothing.filter(
						(item) =>
							item.itemType === selectedItemType &&
							item.gender === selectedGender
					);
					setFilteredClothing(filtered);
					setSelectedSizes({});
					setSelectedQuantities({});
				} catch (err: any) {
					setError(err.message);
				} finally {
					setIsFetchingClothing(false);
				}
			} else {
				setFilteredClothing([]);
			}
		};
		getFilteredClothing();
	}, [selectedGender, selectedItemType, allClothing]);

	const handleSizeChange = (clothingItemId: string, variantId: string) => {
		setSelectedSizes((prev) => ({ ...prev, [clothingItemId]: variantId }));
	};



	const handleQuantityChange = (clothingItemId: string, quantity: number) => {
		setSelectedQuantities((prev) => ({ ...prev, [clothingItemId]: quantity }));
	};

	const handleAddToCart = (item: ClothingItem) => {
		const selectedVariantId = selectedSizes[item.id];
		if (!selectedVariantId) {
			toast({
				variant: "destructive",
				title: "Error",
				description: `Por favor, seleccione una talla para ${item.name}.`,
			});
			return;
		}

		const quantity = selectedQuantities[item.id] || 1;
		if (quantity <= 0) {
			toast({
				variant: "destructive",
				title: "Error",
				description: "La cantidad debe ser mayor a cero.",
			});
			return;
		}

		const selectedVariant = item.variants.find(
			(v) => v.id === selectedVariantId
		);
		if (!selectedVariant) return;

		const cartItemId = `${item.id}-${selectedVariant.id}`;
		const existingItemIndex = cart.findIndex(
			(cartItem) => cartItem.id === cartItemId
		);

		if (existingItemIndex !== -1) {
			const updatedCart = [...cart];
			const newQuantity = updatedCart[existingItemIndex].quantity + quantity;
			updatedCart[existingItemIndex].quantity = newQuantity;
			setCart(updatedCart);
			toast({
				description: `Se actualizó la cantidad de ${item.name} (${selectedVariant.talla}) a ${newQuantity}.`,
			});
		} else {
			const precioFinal = selectedVariant.precio;
			const newItem: CartItem = {
				id: cartItemId,
				clothingItemId: item.id,
				variantId: selectedVariant.id,
				name: item.name,
				talla: selectedVariant.talla,
				precioFinal: precioFinal,
				quantity: quantity,
			};
			setCart([...cart, newItem]);
			toast({
				title: "Agregado",
				description: `${newItem.name} (${newItem.talla}) se ha añadido al carrito.`,
			});
		}
	};

	const handleRemoveFromCart = (itemId: string) => {
		setCart(cart.filter((item) => item.id !== itemId));
		toast({
			description: "Prenda eliminada del carrito.",
		});
	};

	const handleSubmitOrder = async () => {
		if (!employee || cart.length === 0) {
			toast({
				variant: "destructive",
				title: "Error",
				description:
					"El carrito está vacío o no se ha identificado al empleado.",
			});
			return;
		}
		setIsSubmitting(true);

		try {
			const tablaDespacho: OrderItemPayload[] = cart.map((cartItem) => {
				const clothingItem = allClothing.find(
					(c) => c.id === cartItem.clothingItemId
				);
				if (!clothingItem)
					throw new Error(
						`No se encontró el artículo de ropa con ID: ${cartItem.clothingItemId}`
					);

				const variant = clothingItem.variants.find(
					(v) => v.id === cartItem.variantId
				);
				if (!variant)
					throw new Error(
						`No se encontró la variante con ID: ${cartItem.variantId}`
					);

				return {
					nombre_articulo: clothingItem.name,
					subsidio_genesis: variant.subsidio.toFixed(2),
					tipo_articulo: clothingItem.itemType,
					genero_articulo: clothingItem.gender,
					cantidad_solicitada: cartItem.quantity.toString(),
					sku: variant.id, // variant.id is the SKU
					precio_colaborador: variant.precio.toFixed(2),
					talla: variant.talla,
					cantidad_despachada: "0",
				};
			});

			const payload: OrderPayload = {
				nombre_solicitante: employee.name,
				centro_trabajo: employee.position,
				codigo_empleado: employee.id,
				tipo_pedido: "REEMPLAZO",
				tabla_despacho: tablaDespacho,
				employee_phone: phoneFromUrl || employee.phone,
			};

			console.log("Submitting order", payload);
			await submitOrder(payload);

			toast({
				title: "Pedido Realizado",
				description: `Tu pedido ha sido enviado con éxito.`,
				variant: "default",
				className: "bg-green-100 border-green-400",
			});

			// We don't reset the form but we can clear the cart and selections
			setCart([]);
			setSelectedSizes({});
			setSelectedQuantities({});
			setSelectedItemType("");
			setSelectedGender("");
		} catch (err: any) {
			toast({
				variant: "destructive",
				title: "Error al realizar pedido",
				description: `Hubo un problema al enviar tu pedido: ${err.message}`,
			});
		} finally {
			setIsSubmitting(false);
		}
	};
	const totalCart = cart.reduce(
		(total, item) => total + item.precioFinal * item.quantity,
		0
	);

	return (
		<main className="min-h-screen w-full bg-background p-4 sm:p-8 flex items-start justify-center">
			<Card className="w-full max-w-4xl shadow-lg">
				<CardHeader>
					<CardTitle className="font-headline text-3xl text-primary flex items-center gap-3">
						<Shirt className="w-8 h-8" /> Formulario de Pedido de Uniformes
					</CardTitle>
					<CardDescription>
						Completa los siguientes pasos para solicitar tus uniformes.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-6">
					{error && (
						<Alert variant="destructive">
							<AlertCircle className="h-4 w-4" />
							<AlertTitle>Error</AlertTitle>
							<AlertDescription>{error}</AlertDescription>
						</Alert>
					)}

					{isLookingUpEmployee && (
						<div className="flex items-center justify-center p-8 gap-3 text-muted-foreground">
							<Loader2 className="animate-spin" />
							<span>Buscando información del colaborador...</span>
						</div>
					)}

					{employee && (
						<>
							<Separator />
							<div className="space-y-6 animate-in fade-in-50 duration-500">
								<div>
									<h3 className="text-lg font-semibold mb-4">
										Información del Colaborador
									</h3>
									<div className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-lg bg-secondary p-4">
										<div className="flex items-center gap-3">
											<User className="text-primary" />
											<div>
												<p className="text-sm text-muted-foreground">Nombre</p>
												<p className="font-semibold">{employee.name}</p>
											</div>
										</div>
										<div className="flex items-center gap-3">
											<Briefcase className="text-primary" />
											<div>
												<p className="text-sm text-muted-foreground">Sucursal</p>
												<p className="font-semibold">{employee.position}</p>
											</div>
										</div>
										<div className="flex items-center gap-3">
											<Building2 className="text-primary" />
											<div>
												<p className="text-sm text-muted-foreground">Empresa</p>
												<p className="font-semibold">{employee.subCompany}</p>
											</div>
										</div>
									</div>
								</div>

								<div className="space-y-4">
									<Label className="text-lg font-semibold">
										Seleccionar Prendas
									</Label>

									<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
										<div className="space-y-2">
											<Label htmlFor="item-type-select">Tipo de Artículo</Label>
											<Select
												value={selectedItemType}
												onValueChange={setSelectedItemType}
												disabled={isFetchingClothing || itemTypes.length === 0}>
												<SelectTrigger id="item-type-select">
													<SelectValue
														placeholder={
															isFetchingClothing
																? "Cargando..."
																: itemTypes.length === 0
																? "No hay prendas disponibles"
																: "Seleccione un tipo"
														}
													/>
												</SelectTrigger>
												<SelectContent>
													{itemTypes.map((type) => (
														<SelectItem key={type} value={type}>
															{type}
														</SelectItem>
													))}
												</SelectContent>
											</Select>
										</div>
										<div className="space-y-2">
											<Label htmlFor="gender-select">Género</Label>
											<Select
												value={selectedGender}
												onValueChange={setSelectedGender}
												disabled={
													!selectedItemType ||
													isFetchingClothing ||
													genders.length === 0
												}>
												<SelectTrigger id="gender-select">
													<SelectValue
														placeholder={
															isFetchingClothing
																? "Cargando..."
																: genders.length === 0
																? "No aplica"
																: "Seleccione un género"
														}
													/>
												</SelectTrigger>
												<SelectContent>
													{genders.map((gender) => (
														<SelectItem key={gender} value={gender}>
															{gender}
														</SelectItem>
													))}
												</SelectContent>
											</Select>
										</div>
									</div>

									{isFetchingClothing && (
										<div className="flex items-center gap-2 text-muted-foreground">
											<Loader2 className="animate-spin h-4 w-4" />
											<span>Buscando...</span>
										</div>
									)}

									{filteredClothing.length > 0 && (
										<Card className="mt-4">
											<CardContent className="p-0">
												<Table>
													<TableHeader>
														<TableRow>
															<TableHead>Prenda</TableHead>
															<TableHead></TableHead>
															<TableHead>Talla</TableHead>
															<TableHead>Cantidad</TableHead>
															<TableHead>Precio unitario</TableHead>
															<TableHead className="text-right">
																Ordenar
															</TableHead>
														</TableRow>
													</TableHeader>
													<TableBody>
														{filteredClothing.map((item) => {
															const selectedVariantId = selectedSizes[item.id];
															const selectedVariant = selectedVariantId
																? item.variants.find(
																		(v) => v.id === selectedVariantId
																  )
																: null;
															const finalPrice = selectedVariant
																? selectedVariant.precio
																: null;

															const getImagePath = () => {
																let folder = "";
																if (item.itemType === "ACCESORIOS") {
																	folder = "ACCESORIOS";
																} else if (item.gender) {
																	folder = item.gender.toUpperCase();
																}
																const imageName = item.name
																	.replace(/[()/\s]+/g, "-")
																	.toUpperCase();
																return `/images/uniforms/${folder}/${imageName}.png`;
															};
															const imageUrl = getImagePath();

															return (
																<TableRow
																	key={item.id}
																	className="animate-in fade-in-25 duration-300">
																	<TableCell>
																		<Image
																			src={imageUrl}
																			alt={item.name}
																			width={64}
																			height={64}
																			className="rounded-md object-cover w-16 h-16"
																			onError={(e) =>
																				(e.currentTarget.src =
																					"https://placehold.co/64x64/EBF5FF/194e94?text=?")
																			}
																		/>
																	</TableCell>
																	<TableCell className="font-medium">
																		{item.name}
																	</TableCell>
																	<TableCell>
																		<Select
																			onValueChange={(value) =>
																				handleSizeChange(item.id, value)
																			}
																			value={selectedVariantId || ""}>
																			<SelectTrigger className="w-[120px]">
																				<SelectValue placeholder="Talla" />
																			</SelectTrigger>
																			<SelectContent>
																				{item.variants.map((variant) => (
																					<SelectItem
																						key={variant.id}
																						value={variant.id}>
																						{variant.talla}
																					</SelectItem>
																				))}
																			</SelectContent>
																		</Select>
																	</TableCell>
																	<TableCell>
																		<Input
																			type="number"
																			min="1"
																			defaultValue={1}
																			className="w-20"
																			onChange={(e) =>
																				handleQuantityChange(
																					item.id,
																					parseInt(e.target.value, 10)
																				)
																			}
																		/>
																	</TableCell>
																	<TableCell className="font-mono w-[140px]">
																		{selectedVariant ? (
																			<span>Q{finalPrice?.toFixed(2)}</span>
																		) : (
																			<span className="text-muted-foreground">
																				-
																			</span>
																		)}
																	</TableCell>
																	<TableCell className="text-right">
																		<Button
																			variant="outline"
																			size="icon"
																			onClick={() => handleAddToCart(item)}
																			disabled={
																				!selectedVariantId || isSubmitting
																			}>
																			<PlusCircle className="h-4 w-4 text-primary" />
																		</Button>
																	</TableCell>
																</TableRow>
															);
														})}
													</TableBody>
												</Table>
											</CardContent>
										</Card>
									)}
								</div>
							</div>
						</>
					)}

					<Separator />

					<div className="space-y-4">
						<h3 className="text-lg font-semibold flex items-center gap-2">
							<ShoppingCart /> Carrito de Compras
						</h3>
						<Card className="border-dashed">
							<CardContent className="p-0">
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Prenda</TableHead>
											<TableHead>Talla</TableHead>
											<TableHead>Cantidad</TableHead>
											<TableHead>P. Unitario</TableHead>
											<TableHead className="text-right">Total</TableHead>
											<TableHead className="text-right">Acción</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{cart.length > 0 ? (
											cart.map((item) => (
												<TableRow
													key={item.id}
													className="animate-in fade-in-25 duration-300">
													<TableCell className="font-medium">
														{item.name}
													</TableCell>
													<TableCell>{item.talla}</TableCell>
													<TableCell>{item.quantity}</TableCell>
													<TableCell className="font-mono">
														Q{item.precioFinal.toFixed(2)}
													</TableCell>
													<TableCell className="text-right font-mono">
														Q{(item.precioFinal * item.quantity).toFixed(2)}
													</TableCell>
													<TableCell className="text-right">
														<Button
															variant="ghost"
															size="icon"
															onClick={() => handleRemoveFromCart(item.id)}
															disabled={isSubmitting}>
															<Trash2 className="h-4 w-4 text-destructive" />
														</Button>
													</TableCell>
												</TableRow>
											))
										) : (
											<TableRow>
												<TableCell
													colSpan={6}
													className="text-center text-muted-foreground py-8">
													El carrito está vacío.
												</TableCell>
											</TableRow>
										)}
									</TableBody>
									{cart.length > 0 && (
										<TableFooter>
											<TableRow>
												<TableCell colSpan={4} className="font-bold">
													Total General
												</TableCell>
												<TableCell className="text-right font-bold font-mono">
													Q{totalCart.toFixed(2)}
												</TableCell>
												<TableCell></TableCell>
											</TableRow>
										</TableFooter>
									)}
								</Table>
							</CardContent>
						</Card>
					</div>
				</CardContent>
				<CardFooter>
					<Button
						onClick={handleSubmitOrder}
						disabled={!employee || cart.length === 0 || isSubmitting}
						className="w-full text-lg py-6">
						{isSubmitting ? <Loader2 className="animate-spin" /> : <Send />}
						<span className="ml-2">
							{isSubmitting ? "Enviando..." : "Realizar Pedido"}
						</span>
					</Button>
				</CardFooter>
			</Card>
		</main>
	);
}
