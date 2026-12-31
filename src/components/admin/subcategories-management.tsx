"use client";

import {
  createSubcategory,
  deleteSubcategory,
  moveSubcategoryDown,
  moveSubcategoryUp,
  toggleSubcategoryActive,
  updateSubcategory,
} from "@/actions/admin/subcategories";
import {
  SubcategoriesManager, type CatalogSubcategory, type SubcategoryActions,
} from "@/components/catalog/subcategories-manager";

interface AdminSubcategoriesManagementProps {
  initialSubcategories: CatalogSubcategory[];
  categories: { id: number; name: string }[];
}

const actions: SubcategoryActions = {
  create: data => createSubcategory(Number(data.categoryId), data.name, data.description, data.isActive),
  update: (id, data) => updateSubcategory(id, Number(data.categoryId), data.name, data.description, data.isActive),
  remove: deleteSubcategory,
  toggle: toggleSubcategoryActive,
  move: ({ id, categoryId, displayOrder }, direction) =>
    direction === "up" ? moveSubcategoryUp(id, categoryId, displayOrder) : moveSubcategoryDown(id, categoryId, displayOrder),
};

export function AdminSubcategoriesManagement({ initialSubcategories, categories }: AdminSubcategoriesManagementProps) {
  return <SubcategoriesManager subcategories={initialSubcategories} categories={categories} actions={actions} />;
}
