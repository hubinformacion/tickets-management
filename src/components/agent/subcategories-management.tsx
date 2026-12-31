"use client";

import {
  createAgentSubcategory,
  deleteAgentSubcategory,
  toggleAgentSubcategoryActive,
  updateAgentSubcategory,
} from "@/actions/agent/subcategories";
import {
  SubcategoriesManager, type CatalogSubcategory, type SubcategoryActions,
} from "@/components/catalog/subcategories-manager";
import type { SubcategoryFormData } from "@/components/catalog/subcategory-form-dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface AgentSubcategoriesManagementProps {
  subcategories: CatalogSubcategory[];
  categories: { id: number; name: string }[];
}

function toFormData(data: SubcategoryFormData, id?: number): FormData {
  const formData = new FormData();
  if (id !== undefined) formData.set("id", String(id));
  formData.set("categoryId", data.categoryId);
  formData.set("name", data.name);
  formData.set("description", data.description);
  formData.set("isActive", String(data.isActive));
  return formData;
}

const actions: SubcategoryActions = {
  create: data => createAgentSubcategory(toFormData(data)),
  update: (id, data) => updateAgentSubcategory(toFormData(data, id)),
  remove: deleteAgentSubcategory,
  toggle: toggleAgentSubcategoryActive,
};

export function AgentSubcategoriesManagement({ subcategories, categories }: AgentSubcategoriesManagementProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Subcategorías</CardTitle>
        <CardDescription>Gestiona las subcategorías de tus categorías</CardDescription>
      </CardHeader>
      <CardContent>
        <SubcategoriesManager subcategories={subcategories} categories={categories} actions={actions} />
      </CardContent>
    </Card>
  );
}
