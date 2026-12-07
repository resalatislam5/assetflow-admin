import { api } from '../../../../app/api/api';
import { CREATE_TAG } from '../../../../app/utils/CreateTags';
import type { Response } from '../../../../common/types/common.type';
import type {
  ICashDrawerListItem,
  ICashDrawerMovementPayload,
  ICashDrawerQuery,
  ICashDrawerSingle,
  ICashDrawerSummary,
  ICloseCashDrawerPayload,
  IOpenCashDrawerPayload,
} from '../types/cashDrawerTypes';

const cashDrawerEndpoints = api.injectEndpoints({
  endpoints: (build) => ({
    getCashDrawerList: build.query<
      Response<ICashDrawerListItem[]>,
      ICashDrawerQuery | void
    >({
      query: (params) => ({
        url: '/admin/cash-drawers',
        params: params || {},
      }),
      providesTags: () => [CREATE_TAG('CASH_DRAWER')],
    }),
    getCashDrawerSummary: build.query<Response<ICashDrawerSummary>, void>({
      query: () => ({
        url: '/admin/cash-drawers/summary',
      }),
      providesTags: () => [CREATE_TAG('CASH_DRAWER')],
    }),
    getActiveCashDrawer: build.query<
      Response<ICashDrawerSingle | null>,
      { account_id?: number } | void
    >({
      query: (params) => ({
        url: '/admin/cash-drawers/active',
        params: params || {},
      }),
      providesTags: () => [CREATE_TAG('CASH_DRAWER')],
    }),
    getSingleCashDrawer: build.query<
      Response<ICashDrawerSingle>,
      number | string
    >({
      query: (id) => ({
        url: `/admin/cash-drawers/${id}`,
      }),
      providesTags: () => [CREATE_TAG('CASH_DRAWER')],
    }),
    openCashDrawer: build.mutation<
      Response<{ id: number; session_number: string }>,
      IOpenCashDrawerPayload
    >({
      query: (body) => ({
        url: '/admin/cash-drawers/open',
        method: 'POST',
        body,
      }),
      invalidatesTags: () => [CREATE_TAG('CASH_DRAWER'), CREATE_TAG('ACCOUNT')],
    }),
    addCashDrawerMovement: build.mutation<
      Response<{ id: number; movement_number: string }>,
      { id: number; body: ICashDrawerMovementPayload }
    >({
      query: ({ id, body }) => ({
        url: `/admin/cash-drawers/${id}/movements`,
        method: 'POST',
        body,
      }),
      invalidatesTags: () => [
        CREATE_TAG('CASH_DRAWER'),
        CREATE_TAG('ACCOUNT'),
        CREATE_TAG('GENERAL_JOURNAL'),
        CREATE_TAG('GENERAL_LEDGER'),
        CREATE_TAG('TRIAL_BALANCE'),
        CREATE_TAG('BALANCE_SHEET'),
      ],
    }),
    closeCashDrawer: build.mutation<
      Response<{
        id: number;
        session_number: string;
        expected_cash: number;
        closing_cash: number;
        variance_amount: number;
      }>,
      { id: number; body: ICloseCashDrawerPayload }
    >({
      query: ({ id, body }) => ({
        url: `/admin/cash-drawers/${id}/close`,
        method: 'POST',
        body,
      }),
      invalidatesTags: () => [
        CREATE_TAG('CASH_DRAWER'),
        CREATE_TAG('ACCOUNT'),
        CREATE_TAG('GENERAL_JOURNAL'),
        CREATE_TAG('GENERAL_LEDGER'),
        CREATE_TAG('TRIAL_BALANCE'),
        CREATE_TAG('BALANCE_SHEET'),
      ],
    }),
  }),
});

export const {
  useGetCashDrawerListQuery,
  useGetCashDrawerSummaryQuery,
  useGetActiveCashDrawerQuery,
  useGetSingleCashDrawerQuery,
  useOpenCashDrawerMutation,
  useAddCashDrawerMovementMutation,
  useCloseCashDrawerMutation,
} = cashDrawerEndpoints;
