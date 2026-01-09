import UniformOrderForm from "@/components/ui/uniform-order-form";

export default function Home({
	searchParams,
}: {
	searchParams: { [key: string]: string | string[] | undefined };
}) {
	const employeeIdParam =
		typeof searchParams.x === "string" ? searchParams.x : undefined;
	const phoneParam =
		typeof searchParams.y === "string" ? searchParams.y : undefined;

	return (
		<UniformOrderForm
			employeeIdParam={employeeIdParam}
			phoneParam={phoneParam}
		/>
	);
}
