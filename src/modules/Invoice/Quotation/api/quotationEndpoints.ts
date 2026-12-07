import { api } from '../../../../app/api/api';
import { CREATE_TAG } from '../../../../app/utils/CreateTags';
import type { Response } from '../../../../common/types/common.type';
import type {
  IConvertQuotationPayload,
  IConvertQuotationResponse,
  ICreateQuotationPayload,
  IQuotation,
  IQuotationListItem,
  IQuotationQuery,
  IQuotationSummary,
  IUpdateQuotationPayload,
  QuotationStatus,
} from '../types/quotationTypes';

const quotationEndpoints = api.injectEndpoints({
  endpoints: (build) => ({
    getQuotationList: build.query<Response<IQuotationListItem[]>, IQuotationQuery>({
      query: (query) => ({
        url: 'admin/quotations',
        params: query,
      }),
      providesTags: () => [CREATE_TAG('QUOTATION')],
    }),

    getQuotationSummary: build.query<Response<IQuotationSummary>, void>({
      query: () => ({
        url: 'admin/quotations/summary',
      }),
      providesTags: () => [CREATE_TAG('QUOTATION')],
    }),

    getSingleQuotation: build.query<Response<IQuotation>, string | number>({
      query: (id) => ({
        url: `admin/quotations/${id}`,
      }),
      providesTags: () => [CREATE_TAG('QUOTATION')],
    }),

    createQuotation: build.mutation<
      Response<{ id: number; quotation_number: string }>,
      ICreateQuotationPayload
    >({
      query: (body) => ({
        url: 'admin/quotations',
        method: 'POST',
        body,
      }),
      invalidatesTags: () => [CREATE_TAG('QUOTATION')],
    }),

    updateQuotation: build.mutation<
      Response<{ id: number; quotation_number: string }>,
      { id: string | number; body: IUpdateQuotationPayload }
    >({
      query: ({ id, body }) => ({
        url: `admin/quotations/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: () => [CREATE_TAG('QUOTATION')],
    }),

    updateQuotationStatus: build.mutation<
      Response<unknown>,
      { id: string | number; status: Exclude<QuotationStatus, 'CONVERTED'> }
    >({
      query: ({ id, status }) => ({
        url: `admin/quotations/${id}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: () => [CREATE_TAG('QUOTATION')],
    }),

    convertQuotationToInvoice: build.mutation<
      Response<IConvertQuotationResponse>,
      { id: string | number; body?: IConvertQuotationPayload }
    >({
      query: ({ id, body }) => ({
        url: `admin/quotations/${id}/convert`,
        method: 'POST',
        body: body || {},
      }),
      invalidatesTags: () => [
        CREATE_TAG('QUOTATION'),
        CREATE_TAG('INVOICE'),
        CREATE_TAG('ORDER'),
        CREATE_TAG('STOCK'),
        CREATE_TAG('CUSTOMER'),
        CREATE_TAG('CUSTOMER_LEDGER'),
        CREATE_TAG('DASHBOARD'),
      ],
    }),

    deleteQuotation: build.mutation<Response<unknown>, string | number>({
      query: (id) => ({
        url: `admin/quotations/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: () => [CREATE_TAG('QUOTATION')],
    }),

    duplicateQuotation: build.mutation<
      Response<{ id: number; quotation_number: string }>,
      string | number
    >({
      query: (id) => ({
        url: `admin/quotations/${id}/duplicate`,
        method: 'POST',
      }),
      invalidatesTags: () => [CREATE_TAG('QUOTATION')],
    }),
  }),
});

export const {
  useGetQuotationListQuery,
  useGetQuotationSummaryQuery,
  useGetSingleQuotationQuery,
  useLazyGetSingleQuotationQuery,
  useCreateQuotationMutation,
  useUpdateQuotationMutation,
  useUpdateQuotationStatusMutation,
  useConvertQuotationToInvoiceMutation,
  useDeleteQuotationMutation,
  useDuplicateQuotationMutation,
} = quotationEndpoints;
