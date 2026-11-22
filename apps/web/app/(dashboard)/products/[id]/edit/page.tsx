'use client';

import React, { useEffect, useState } from 'react';
import { ProductForm } from '@/components/products/ProductForm';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

export default function EditProductPage({ params }: { params: { id: string } }) {
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    async function fetchProduct() {
      try {
        const res = await fetch(`/api/products/${params.id}`);
        const data = await res.json();
        if (res.ok && data.product) {
          setProduct(data.product);
        } else {
          showToast('error', data.error || 'محصول یافت نشد.');
        }
      } catch {
        showToast('error', 'خطا در دریافت مشخصات محصول');
      } finally {
        setLoading(false);
      }
    }
    fetchProduct();
  }, [params.id, showToast]);

  if (loading) {
    return (
      <div className="p-20 text-center text-muted-foreground space-y-3">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
        <p className="text-xs">در حال بارگذاری اطلاعات کالا...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="p-12 text-center text-muted-foreground">
        <p className="text-sm font-semibold">محصول مورد نظر یافت نشد یا حذف شده است.</p>
      </div>
    );
  }

  return (
    <div className="py-4">
      <ProductForm initialData={product} isEdit />
    </div>
  );
}
