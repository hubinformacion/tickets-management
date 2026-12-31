"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { CatalogEditButtons, CatalogMoveButtons, type MoveDirection } from "@/components/catalog/catalog-row-actions";
import { CategoryFormDialog, type CategoryFormData } from "@/components/catalog/category-form-dialog";
import { useCatalogAction, type CatalogResult } from "@/components/catalog/use-catalog-action";
import { DeleteConfirmDialog } from "@/components/shared/delete-confirm-dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export interface CatalogCategory {
  id: number;
  name: string;
  description: string | null;
  isActive: boolean;
  displayOrder: number;
  attentionAreaId?: number | null;
  subcategories?: { id: number; name: string; isActive: boolean }[];
}

export interface CategoryActions {
  create: (data: CategoryFormData) => Promise<CatalogResult>;
  update: (id: number, data: CategoryFormData) => Promise<CatalogResult>;
  remove: (id: number) => Promise<CatalogResult>;
  toggle: (id: number, isActive: boolean) => Promise<CatalogResult>;
  /** Solo la administración reordena; sin esta acción no se muestran los controles. */
  move?: (id: number, currentOrder: number, direction: MoveDirection) => Promise<CatalogResult>;
}

interface CategoriesManagerProps {
  categories: CatalogCategory[];
  actions: CategoryActions;
  /** Habilita la columna y el selector de área. Se omite en la vista de una sola área. */
  attentionAreas?: { id: number; name: string }[];
}

const EMPTY_FORM: CategoryFormData = { name: "", description: "", isActive: true, attentionAreaId: undefined };

export function CategoriesManager({ categories, actions, attentionAreas }: CategoriesManagerProps) {
  const { isPending, run } = useCatalogAction();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CatalogCategory | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const { move } = actions;

  const orderedCategories = useMemo(() => [...categories].sort((a, b) =>
    (a.attentionAreaId ?? 0) - (b.attentionAreaId ?? 0) || a.displayOrder - b.displayOrder || a.id - b.id
  ), [categories]);

  const openCreate = () => {
    setEditingCategory(null);
    setFormData(EMPTY_FORM);
    setIsDialogOpen(true);
  };

  const openEdit = (category: CatalogCategory) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      description: category.description || "",
      isActive: category.isActive,
      attentionAreaId: category.attentionAreaId || undefined,
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = () => {
    if (!formData.name.trim()) {
      toast.error("El nombre es requerido");
      return;
    }
    run(
      () => editingCategory ? actions.update(editingCategory.id, formData) : actions.create(formData),
      {
        successMessage: editingCategory ? "Categoría actualizada" : "Categoría creada",
        onSuccess: () => setIsDialogOpen(false),
      },
    );
  };

  const handleDelete = () => {
    if (!deleteId) return;
    run(() => actions.remove(deleteId), {
      successMessage: "Categoría eliminada",
      onSuccess: () => setDeleteId(null),
    });
  };

  // El orden es independiente en cada área.
  const isSameArea = (category: CatalogCategory, other: CatalogCategory | undefined) =>
    other !== undefined && (other.attentionAreaId ?? null) === (category.attentionAreaId ?? null);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {categories.length} categoría(s) total(es)
        </p>
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" />
          Nueva categoría
        </Button>
      </div>

      <CategoryFormDialog
        isOpen={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        isEditing={editingCategory !== null}
        formData={formData}
        onFormDataChange={setFormData}
        attentionAreas={attentionAreas}
        onSubmit={handleSubmit}
        isPending={isPending}
      />

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              {attentionAreas ? <TableHead>Área de atención</TableHead> : null}
              <TableHead>Descripción</TableHead>
              <TableHead>Subcategorías</TableHead>
              <TableHead className="w-[100px]">Estado</TableHead>
              <TableHead className="w-[150px] text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orderedCategories.length === 0 ? (
              <TableRow>
                <TableCell colSpan={attentionAreas ? 6 : 5} className="text-center text-muted-foreground">
                  No hay categorías. Crea una nueva.
                </TableCell>
              </TableRow>
            ) : (
              orderedCategories.map((category, index) => (
                <TableRow key={category.id}>
                  <TableCell className="font-medium">{category.name}</TableCell>
                  {attentionAreas ? (
                    <TableCell>
                      {category.attentionAreaId
                        ? attentionAreas.find(area => area.id === category.attentionAreaId)?.name || "N/A"
                        : "Todas"}
                    </TableCell>
                  ) : null}
                  <TableCell className="text-sm text-muted-foreground max-w-[250px]">
                    <span className="block truncate" title={category.description || ""}>
                      {category.description || "-"}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm">
                    {category.subcategories?.length || 0} subcategoría(s)
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={category.isActive}
                      onCheckedChange={isActive => run(() => actions.toggle(category.id, isActive), {
                        successMessage: `Categoría ${isActive ? "activada" : "desactivada"}`,
                      })}
                      disabled={isPending}
                      aria-label={`${category.isActive ? "Desactivar" : "Activar"} categoría ${category.name}`}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {move ? (
                        <CatalogMoveButtons
                          name={category.name}
                          disabled={isPending}
                          isFirst={!isSameArea(category, orderedCategories[index - 1])}
                          isLast={!isSameArea(category, orderedCategories[index + 1])}
                          onMove={direction => run(() => move(category.id, category.displayOrder, direction))}
                        />
                      ) : null}
                      <CatalogEditButtons
                        name={category.name}
                        disabled={isPending}
                        onEdit={() => openEdit(category)}
                        onDelete={() => setDeleteId(category.id)}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <DeleteConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => !open && setDeleteId(null)}
        onConfirm={handleDelete}
        title="¿Eliminar categoría?"
        description="Esta acción no se puede deshacer. Se eliminarán también todas las subcategorías asociadas."
      />
    </div>
  );
}
