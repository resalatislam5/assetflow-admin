import { api } from '../../../../app/api/api';
import { CREATE_TAG } from '../../../../app/utils/CreateTags';
import type { Response } from '../../../../common/types/common.type';
import type {
  ICreateStockAdjustmentPayload,
  IStockAdjustment,
  IStockAdjustmentListResponse,
  IStockAdjustmentQuery,
} from '../types/stockAdjustTypes';

const stockAdjustEndpoints = api.injectEndpoints({
  endpoints: (build) => ({
    getStockAdjustments: build.query<
      IStockAdjustmentListResponse,
      IStockAdjustmentQuery
    >({
      query: (query) => ({
        url: 'admin/stock-adjustments',
        params: query,
      }),
      providesTags: () => [CREATE_TAG('STOCK_ADJUST')],
    }),

    getSingleStockAdjustment: build.query<
      Response<IStockAdjustment>,
      string | number
    >({
      query: (id) => ({
        url: `admin/stock-adjustments/${id}`,
      }),
      providesTags: () => [CREATE_TAG('STOCK_ADJUST')],
    }),

    createStockAdjustment: build.mutation<
      Response<{
        stock_id: number;
        adjustment_id?: number;
        batch_id?: number | null;
        previous_quantity: number;
        new_quantity: number;
        quantity_change: number;
      }>,
      ICreateStockAdjustmentPayload
    >({
      query: (body) => ({
        url: 'admin/stock-adjustments',
        method: 'POST',
        body,
      }),
      invalidatesTags: () => [
        CREATE_TAG('STOCK_ADJUST'),
        CREATE_TAG('STOCK'),
        CREATE_TAG('STOCK_REPORT'),
        CREATE_TAG('WAREHOUSE'),
        CREATE_TAG('DAMAGED_PRODUCT_REPORT'),
        CREATE_TAG('STOCK_BATCH_REPORT'),
        CREATE_TAG('GENERAL_JOURNAL'),
        CREATE_TAG('GENERAL_LEDGER'),
        CREATE_TAG('TRIAL_BALANCE'),
        CREATE_TAG('INCOME_STATEMENT'),
        CREATE_TAG('BALANCE_SHEET'),
      ],
    }),
  }),
});

export const {
  useGetStockAdjustmentsQuery,
  useGetSingleStockAdjustmentQuery,
  useCreateStockAdjustmentMutation,
} = stockAdjustEndpoints;

