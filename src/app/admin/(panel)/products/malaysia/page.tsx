import Link from "next/link";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { getAdminLang } from "@/lib/admin/i18n-server";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Empty, PageHeader, Section, inputCls } from "@/components/admin/ui";
import { ringgit } from "@/lib/market";
import { deleteMalaysiaProduct, saveMalaysiaProduct } from "./actions";

export const metadata = { title: "Malaysia" };

type Product = typeof schema.malaysiaProducts.$inferSelect;

function ProductForm({ product, vi }: { product?: Product; vi: boolean }) {
  return (
    <>
      <ActionForm action={saveMalaysiaProduct.bind(null, product?.id ?? null)} resetOnSuccess={!product} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
          <label className="grid gap-1 text-sm font-medium">
            {vi ? "Tên bằng Bahasa Melayu" : "Name in Bahasa Melayu"}
            <input className={inputCls} name="name" required maxLength={150} defaultValue={product?.name} />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            {vi ? "Giá (RM)" : "Price (RM)"}
            <input className={inputCls} name="price" type="number" step="0.01" min="0.01" max="999999.99" required
              defaultValue={product ? (product.priceSen / 100).toFixed(2) : undefined} />
          </label>
        </div>
        <label className="grid gap-1 text-sm font-medium">
          {vi ? "Mô tả bằng Bahasa Melayu" : "Description in Bahasa Melayu"}
          <textarea className={inputCls} name="description" rows={3} maxLength={5000} defaultValue={product?.description} />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          {vi ? "Đường dẫn ảnh" : "Image URL"}
          <input className={inputCls} name="image" maxLength={1000} placeholder="https://…" defaultValue={product?.image} />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input name="active" type="checkbox" defaultChecked={product?.active ?? true} />
          {vi ? "Hiển thị ở Malaysia" : "Show in Malaysia"}
        </label>
        <SubmitButton>{product ? (vi ? "Lưu thay đổi" : "Save changes") : (vi ? "Thêm sản phẩm" : "Add product")}</SubmitButton>
      </ActionForm>
      {product ? (
        <ActionForm action={deleteMalaysiaProduct.bind(null, product.id)} className="mt-4 border-t border-line pt-4"
          confirmText={vi ? "Xóa sản phẩm này khỏi danh mục Malaysia?" : "Remove this product from the Malaysia catalog?"}>
          <SubmitButton className="btn-outline px-3 py-2 text-sm text-sale">{vi ? "Xóa sản phẩm" : "Remove product"}</SubmitButton>
        </ActionForm>
      ) : null}
    </>
  );
}

export default async function MalaysiaProductsPage() {
  await requireUser("products");
  const vi = (await getAdminLang()) === "vi";
  const products = await db.select().from(schema.malaysiaProducts)
    .orderBy(asc(schema.malaysiaProducts.name), asc(schema.malaysiaProducts.id));

  return (
    <>
      <PageHeader title={vi ? "Sản phẩm Malaysia" : "Malaysia products"}
        description={vi ? "Nhập giá bán trực tiếp bằng RM. Cửa hàng Malaysia chỉ hiển thị danh mục." : "Enter prices in RM. The Malaysia storefront displays its catalog."}>
        <Link href="/admin/products" className="btn-ghost px-3 py-2 text-sm">Philippines · PHP</Link>
        <a href="/my" className="btn-outline px-3 py-2 text-sm">{vi ? "Xem cửa hàng" : "View storefront"}</a>
      </PageHeader>
      <div className="space-y-4">
        <Section title={vi ? "Thêm sản phẩm Malaysia" : "Add Malaysia product"}>
          <ProductForm vi={vi} />
        </Section>
        {!products.length ? <Empty>{vi ? "Chưa có sản phẩm Malaysia." : "No Malaysia products yet."}</Empty> : null}
        {products.map((product) => (
          <details key={product.id} className="card p-4 sm:p-5">
            <summary className="cursor-pointer font-semibold">
              {product.name} · {ringgit(product.priceSen)}
              {!product.active ? <span className="ml-2 text-xs font-normal text-mocha">{vi ? "Đang ẩn" : "Hidden"}</span> : null}
            </summary>
            <div className="mt-4"><ProductForm product={product} vi={vi} /></div>
          </details>
        ))}
      </div>
    </>
  );
}
