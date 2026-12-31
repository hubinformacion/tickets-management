"use client";

import {
  createCategory,
  deleteCategory,
  moveCategoryDown,
  moveCategoryUp,
  toggleCategoryActive,
  updateCategory,
} from "@/actions/admin/categories";
import { CategoriesManager, type CatalogCategory, type CategoryActions } from "@/components/catalog/categories-manager";

interface AdminCategoriesManagementProps {
  initialCategories: CatalogCategory[];
  attentionAreas: { id: number; name: string }[];
}

const actions: CategoryActions = {
  create: data => createCategory(data.name, data.description, data.isActive, data.attentionAreaId),
  update: (id, data) => updateCategory(id, data.name, data.description, data.isActive, data.attentionAreaId),
  remove: deleteCategory,
  toggle: toggleCategoryActive,
  move: (id, currentOrder, direction) =>
    direction === "up" ? moveCategoryUp(id, currentOrder) : moveCategoryDown(id, currentOrder),
};

export function AdminCategoriesManagement({ initialCategories, attentionAreas }: AdminCategoriesManagementProps) {
  return <CategoriesManager categories={initialCategories} attentionAreas={attentionAreas} actions={actions} />;
}
