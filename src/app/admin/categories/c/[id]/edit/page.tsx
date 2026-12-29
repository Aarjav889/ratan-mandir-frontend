"use client";

import { useParams } from "next/navigation";
import CustomCategoryEditor from "@/components/admin/CustomCategoryEditor";

export default function EditCustomCategoryPage() {
  const params = useParams<{ id: string }>();
  return <CustomCategoryEditor categoryId={params.id} />;
}
