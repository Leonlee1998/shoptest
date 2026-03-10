import { redirect } from "next/navigation";

export default function PromotionsRedirect() {
    redirect("/admin/marketing?tab=promotions");
}
