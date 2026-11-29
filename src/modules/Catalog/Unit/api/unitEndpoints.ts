import { api } from '../../../../app/api/api';
import { CREATE_TAG } from '../../../../app/utils/CreateTags';
import type { Response } from '../../../../common/types/common.type';
import type {
  ICreateUnit,
  IUnitList,
  IUnitQuery,
  IViewUnit,
} from '../types/unitTypes';

const unitEndpoints = api.injectEndpoints({
  endpoints: (build) => ({
    getUnitList: build.query<Response<IUnitList[]>, IUnitQuery>({
      query: (query) => ({
        url: '/admin/units',
        params: query,
      }),
      providesTags: () => [CREATE_TAG('UNIT')],
    }),
    getSingleUnit: build.query<Response<IViewUnit>, string | number>({
      query: (id) => ({
        url: `/admin/units/${id}`,
      }),
      providesTags: () => [CREATE_TAG('UNIT')],
    }),
    createUnit: build.mutation<Response<string>, ICreateUnit>({
      query: (body) => ({
        url: '/admin/units',
        method: 'POST',
        body,
      }),
      invalidatesTags: () => [CREATE_TAG('UNIT')],
    }),
    updateUnit: build.mutation<
      Response<string>,
      { body: ICreateUnit; id: string | number }
    >({
      query: ({ body, id }) => ({
        url: `/admin/units/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: () => [CREATE_TAG('UNIT')],
    }),
    deleteUnit: build.mutation<Response<string>, string | number>({
      query: (id) => ({
        url: `/admin/units/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: () => [CREATE_TAG('UNIT')],
    }),
  }),
});

export const {
  useGetUnitListQuery,
  useGetSingleUnitQuery,
  useCreateUnitMutation,
  useUpdateUnitMutation,
  useDeleteUnitMutation,
} = unitEndpoints;
