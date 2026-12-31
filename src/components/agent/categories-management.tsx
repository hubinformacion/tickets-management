"use client";

import {
  createAgentCategory,
  deleteAgentCategory,
  toggleAgentCategoryActive,
  updateAgentCategory,
} from "@/actions/agent/categories";
import { CategoriesManager, type CatalogCategory, type CategoryActions } from "@/components/catalog/categories-manager";
import type { CategoryFormData } from "@/components/catalog/category-form-dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface AgentCategoriesManagementProps {
  categories: CatalogCategory[];
}

function toFormData(data: CategoryFormData, id?: number): FormData {
  const formData = new FormData();
  if (id !== undefined) formData.set("id", String(id));
  formData.set("name", data.name);
  formData.set("description", data.description);
  formData.set("isActive", String(data.isActive));
  return formData;
}

const actions: CategoryActions = {
  create: data => createAgentCategory(toFormData(data)),
  update: (id, data) => updateAgentCategory(toFormData(data, id)),
  remove: deleteAgentCategory,
  toggle: toggleAgentCategoryActive,
};

export function AgentCategoriesManagement({ categories }: AgentCategoriesManagementProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Categorías</CardTitle>
        <CardDescription>Gestiona las categorías de tu área de atención</CardDescription>
      </CardHeader>
      <CardContent>
        <CategoriesManager categories={categories} actions={actions} />
      </CardContent>
    </Card>
  );
}
