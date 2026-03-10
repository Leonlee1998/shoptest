import { redirect } from "next/navigation";

export default function CouponsRedirect() {
    redirect("/admin/marketing?tab=coupons");
}
