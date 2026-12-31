"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { CatalogEditButtons, CatalogMoveButtons, type MoveDirection } from "@/components/catalog/catalog-row-actions";
import { SubcategoryFormDialog, type SubcategoryFormData } from "@/components/catalog/subcategory-form-dialog";
import { useCatalogAction, type CatalogResult } from "@/components/catalog/use-catalog-action";
import { DeleteConfirmDialog } from "@/components/shared/delete-confirm-dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export interface CatalogSubcategory {
  id: number;
  categoryId: number;
  name: string;
  description: string | null;
  isActive: boolean;
  displayOrder: number;
  category?: { id: number; name: string };
}

export interface SubcategoryActions {
  create: (data: SubcategoryFormData) => Promise<CatalogResult>;
  update: (id: number, data: SubcategoryFormData) => Promise<CatalogResult>;
  remove: (id: number) => Promise<CatalogResult>;
  toggle: (id: number, isActive: boolean) => Promise<CatalogResult>;
  /** Solo la administración reordena; sin esta acción no se muestra la columna. */
  move?: (subcategory: CatalogSubcategory, direction: MoveDirection) => Promise<CatalogResult>;
}

interface SubcategoriesManagerProps {
  subcategories: CatalogSubcategory[];
  categories: { id: number; name: string }[];
  actions: SubcategoryActions;
}

const EMPTY_FORM: SubcategoryFormData = { categoryId: "", name: "", description: "", isActive: true };

export function SubcategoriesManager({ subcategories, categories, actions }: SubcategoriesManagerProps) {
  const { isPending, run } = useCatalogAction();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSubcategory, setEditingSubcategory] = useState<CatalogSubcategory | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [filterCategoryId, setFilterCategoryId] = useState("all");
  const [formData, setFormData] = useState(EMPTY_FORM);
  const { move } = actions;

  const filteredSubcategories = useMemo(() => filterCategoryId === "all"
    ? subcategories
    : subcategories.filter(subcategory => subcategory.categoryId.toString() === filterCategoryId),
  [subcategories, filterCategoryId]);

  // Las posiciones se calculan por categoría, en el orden recibido del servidor.
  const idsByCategory = useMemo(() => {
    const groups = new Map<number, number[]>();
    for (const { categoryId, id } of subcategories) {
      const ids = groups.get(categoryId);
      if (ids) ids.push(id);
      else groups.set(categoryId, [id]);
    }
    return groups;
  }, [subcategories]);

  const openCreate = () => {
    setEditingSubcategory(null);
    setFormData(EMPTY_FORM);
    setIsDialogOpen(true);
  };

  const openEdit = (subcategory: CatalogSubcategory) => {
    setEditingSubcategory(subcategory);
    setFormData({
      categoryId: subcategory.categoryId.toString(),
      name: subcategory.name,
      description: subcategory.description || "",
      isActive: subcategory.isActive,
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = () => {
    if (!formData.categoryId || !formData.name.trim()) {
      toast.error("La categoría y el nombre son requeridos");
      return;
    }
    run(
      () => editingSubcategory ? actions.update(editingSubcategory.id, formData) : actions.create(formData),
      {
        successMessage: editingSubcategory ? "Subcategoría actualizada" : "Subcategoría creada",
        onSuccess: () => setIsDialogOpen(false),
      },
    );
  };

  const handleDelete = () => {
    if (!deleteId) return;
    run(() => actions.remove(deleteId), {
      successMessage: "Subcategoría eliminada",
      onSuccess: () => setDeleteId(null),
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center gap-4">
        <div className="flex items-center gap-4">
          <p className="text-sm text-muted-foreground">
            {filteredSubcategories.length} subcategoría(s)
            {filterCategoryId !== "all" ? " en esta categoría" : null}
          </p>
          <Select value={filterCategoryId} onValueChange={setFilterCategoryId}>
            <SelectTrigger className="w-[250px]" aria-label="Filtrar por categoría">
              <SelectValue placeholder="Filtrar por categoría" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las categorías</SelectItem>
              {categories.map(category => (
                <SelectItem key={category.id} value={category.id.toString()}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Nueva subcategoría
        </Button>
      </div>

      <SubcategoryFormDialog
        isOpen={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        isEditing={editingSubcategory !== null}
        formData={formData}
        onFormDataChange={setFormData}
        categories={categories}
        onSubmit={handleSubmit}
        isPending={isPending}
      />

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {move ? <TableHead className="w-[50px]">Orden</TableHead> : null}
              <TableHead>Categoría</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Descripción</TableHead>
              <TableHead className="w-[100px]">Estado</TableHead>
              <TableHead className="w-[120px] text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredSubcategories.length === 0 ? (
              <TableRow>
                <TableCell colSpan={move ? 6 : 5} className="text-center text-muted-foreground">
                  {filterCategoryId === "all"
                    ? "No hay subcategorías. Crea una nueva."
                    : "No hay subcategorías en esta categoría"}
                </TableCell>
              </TableRow>
            ) : (
              filteredSubcategories.map(subcategory => {
                const siblings = idsByCategory.get(subcategory.categoryId) ?? [];

                return (
                  <TableRow key={subcategory.id}>
                    {move ? (
                      <TableCell>
                        <div className="flex gap-1">
                          <CatalogMoveButtons
                            name={subcategory.name}
                            disabled={isPending}
                            isFirst={siblings[0] === subcategory.id}
                            isLast={siblings.at(-1) === subcategory.id}
                            onMove={direction => run(() => move(subcategory, direction))}
                          />
                        </div>
                      </TableCell>
                    ) : null}
                    <TableCell className="font-medium text-sm">
                      {subcategory.category?.name
                        || categories.find(category => category.id === subcategory.categoryId)?.name
                        || "N/A"}
                    </TableCell>
                    <TableCell className="font-medium">{subcategory.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-[250px]">
                      <span className="block truncate" title={subcategory.description || ""}>
                        {subcategory.description || "-"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={subcategory.isActive}
                        onCheckedChange={isActive => run(() => actions.toggle(subcategory.id, isActive), {
                          successMessage: `Subcategoría ${isActive ? "activada" : "desactivada"}`,
                        })}
                        disabled={isPending}
                        aria-label={`${subcategory.isActive ? "Desactivar" : "Activar"} subcategoría ${subcategory.name}`}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <CatalogEditButtons
                          name={subcategory.name}
                          disabled={isPending}
                          onEdit={() => openEdit(subcategory)}
                          onDelete={() => setDeleteId(subcategory.id)}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <DeleteConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => !open && setDeleteId(null)}
        onConfirm={handleDelete}
        title="¿Eliminar subcategoría?"
        description="Esta acción no se puede deshacer. Si hay tickets que la usan, desactívala en lugar de eliminarla."
      />
    </div>
  );
}
