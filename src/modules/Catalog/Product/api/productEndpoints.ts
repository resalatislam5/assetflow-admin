import { api } from '../../../../app/api/api';
import { CREATE_TAG } from '../../../../app/utils/CreateTags';
import type { Response } from '../../../../common/types/common.type';
import type {
  IBulkImportProductPayload,
  IBulkImportResult,
  IBulkUpdateProductStatusPayload,
  ICreateProduct,
  IPOSBarcodeMatch,
  IProductList,
  IProductQuery,
  IViewProduct,
} from '../types/productTypes';

const productEndpoints = api.injectEndpoints({
  endpoints: (build) => ({
    getProductList: build.query<Response<IProductList[]>, IProductQuery>({
      query: (query) => ({
        url: '/admin/products',
        params: query,
      }),
      providesTags: () => [CREATE_TAG('PRODUCT')],
    }),
    getSingleProduct: build.query<Response<IViewProduct>, string | number>({
      query: (id) => ({
        url: `/admin/products/${id}`,
      }),
      providesTags: () => [CREATE_TAG('PRODUCT')],
    }),
    lookupProductByBarcode: build.query<Response<IPOSBarcodeMatch>, string>({
      query: (code) => ({
        url: `/admin/products/barcode/${encodeURIComponent(code)}`,
      }),
    }),
    createProduct: build.mutation<Response<string>, ICreateProduct | FormData>({
      query: (body) => ({
        url: '/admin/products',
        method: 'POST',
        body,
      }),
      invalidatesTags: () => [CREATE_TAG('PRODUCT')],
    }),
    bulkImportProducts: build.mutation<
      Response<IBulkImportResult>,
      IBulkImportProductPayload
    >({
      query: (body) => ({
        url: '/admin/products/bulk-import',
        method: 'POST',
        body,
      }),
      invalidatesTags: () => [CREATE_TAG('PRODUCT'), CREATE_TAG('CATEGORY'), CREATE_TAG('BRAND')],
    }),
    bulkUpdateProductStatus: build.mutation<
      Response<{ updated_count: number; ids: number[] }>,
      IBulkUpdateProductStatusPayload
    >({
      query: (body) => ({
        url: '/admin/products/bulk-status',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: () => [CREATE_TAG('PRODUCT')],
    }),
    updateProduct: build.mutation<
      Response<string>,
      { body: ICreateProduct | FormData; id: string | number }
    >({
      query: ({ body, id }) => ({
        url: `/admin/products/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: () => [CREATE_TAG('PRODUCT')],
    }),
    deleteProduct: build.mutation<Response<string>, string | number>({
      query: (id) => ({
        url: `/admin/products/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: () => [CREATE_TAG('PRODUCT')],
    }),
  }),
});

export const {
  useGetProductListQuery,
  useLazyGetProductListQuery,
  useGetSingleProductQuery,
  useLazyGetSingleProductQuery,
  useLazyLookupProductByBarcodeQuery,
  useCreateProductMutation,
  useBulkImportProductsMutation,
  useBulkUpdateProductStatusMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
} = productEndpoints;
