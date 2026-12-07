import { api } from '../../../../app/api/api';
import { CREATE_TAG } from '../../../../app/utils/CreateTags';
import type { Response } from '../../../../common/types/common.type';
import type {
  IProductList,
  IProductQuery,
  IViewProduct,
} from '../../../Catalog/Product/types/productTypes';
import type {
  ICreatePOSInvoicePayload,
  IPOSCompletedOrder,
  IPOSInvoiceQuote,
  IQuotePOSInvoicePayload,
} from '../types/posTerminalTypes';

const posTerminalEndpoints = api.injectEndpoints({
  endpoints: (build) => ({
    getPOSProductList: build.query<Response<IProductList[]>, IProductQuery>({
      query: (query) => ({
        url: '/admin/products',
        params: {
          ...query,
          limit: query.limit || 100,
        },
      }),
      providesTags: () => [CREATE_TAG('PRODUCT')],
    }),

    getPOSProductDetails: build.query<Response<IViewProduct>, number | string>({
      query: (id) => ({
        url: `/admin/products/${id}`,
      }),
      providesTags: () => [CREATE_TAG('PRODUCT')],
    }),

    createPOSInvoice: build.mutation<
      Response<IPOSCompletedOrder>,
      ICreatePOSInvoicePayload
    >({
      query: (body) => ({
        url: 'admin/invoices/pos',
        method: 'POST',
        body,
      }),
      invalidatesTags: () => [
        CREATE_TAG('INVOICE'),
        CREATE_TAG('ORDER'),
        CREATE_TAG('STOCK'),
        CREATE_TAG('PRODUCT'),
        CREATE_TAG('ACCOUNT'),
        CREATE_TAG('CASH_DRAWER'),
      ],
    }),

    quotePOSInvoice: build.query<
      Response<IPOSInvoiceQuote>,
      IQuotePOSInvoicePayload
    >({
      query: (body) => ({
        url: 'admin/invoices/pos/quote',
        method: 'POST',
        body,
      }),
    }),
  }),
});

export const {
  useGetPOSProductListQuery,
  useLazyGetPOSProductListQuery,
  useLazyGetPOSProductDetailsQuery,
  useCreatePOSInvoiceMutation,
  useLazyQuotePOSInvoiceQuery,
} = posTerminalEndpoints;

export default posTerminalEndpoints;
