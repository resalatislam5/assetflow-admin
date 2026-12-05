import { useState } from 'react';
import { Button, Card, Col, Divider, Form, Row, Space, Typography, type UploadFile } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useForm } from 'antd/es/form/Form';
import { useAppDispatch } from '../../../app/hooks/hooks';
import { closeModal } from '../../../app/features/modalSlice';
import {
  FormFileUpload,
  FormInputDate,
  FormInputNumber,
  FormInputText,
  FormInputTextArea,
} from '../../../common/Form/FormIInput';
import { SelectHead } from '../../../common/SelectWithApi/Select';
import { PaymentMethodWithAccount } from '../../../common/SelectWithApi/PaymentMethodWithAccount';
import { useCreateExpenseMutation } from '../api/expenseEndpoints';
import { numberWithComma } from '../../../common/utils/numberFormate';

interface IExpenseFormValues {
  payment_method?: string;
  account_id: number;
  expense_date: dayjs.Dayjs;
  reference_no?: string;
  notes?: string;
  receipt_image?: UploadFile[];
  items: Array<{
    head_id: number;
    amount: number;
    description?: string;
  }>;
}

const CreateExpenseModal = () => {
  const [form] = useForm<IExpenseFormValues>();
  const dispatch = useAppDispatch();
  const [createExpense, { isLoading }] = useCreateExpenseMutation();
  const [fileList, setFileList] = useState<UploadFile[]>([]);

  const watchedItems = Form.useWatch('items', form) || [];
  const grandTotal = watchedItems.reduce(
    (sum, item) => sum + (Number(item?.amount) || 0),
    0,
  );

  const onFinish = (values: IExpenseFormValues) => {
    const formattedDate = values.expense_date
      ? dayjs(values.expense_date).format('YYYY-MM-DD')
      : dayjs().format('YYYY-MM-DD');

    const formData = new FormData();
    formData.append('account_id', String(values.account_id));
    formData.append('expense_date', formattedDate);

    if (values.reference_no?.trim()) {
      formData.append('reference_no', values.reference_no.trim());
    }

    if (values.notes?.trim()) {
      formData.append('notes', values.notes.trim());
    }

    formData.append(
      'items',
      JSON.stringify(
        values.items.map((item) => ({
          head_id: Number(item.head_id),
          amount: Number(item.amount),
          description: item.description?.trim() || undefined,
        })),
      ),
    );

    const receiptFile = fileList?.[0]?.originFileObj;
    if (receiptFile) {
      formData.append('receipt_image', receiptFile);
    }

    createExpense(formData)
      .unwrap()
      .then(() => {
        form.resetFields();
        setFileList([]);
      });
  };

  return (
    <Card size='small' className='modal-container'>
      <Form
        form={form}
        layout='vertical'
        onFinish={onFinish}
        initialValues={{
          expense_date: dayjs(),
          items: [{ head_id: undefined, amount: undefined, description: '' }],
        }}
      >
        <Row gutter={[12, 0]}>
          <FormInputDate
            label='Expense Date'
            name='expense_date'
            required
            xs={24}
            sm={12}
            md={12}
            lg={12}
          />
          <FormInputText
            label='Reference No'
            name='reference_no'
            placeholder='External bill / invoice / receipt ref'
            rules={[{ max: 150, message: 'Reference no must not exceed 150 characters' }]}
            xs={24}
            sm={12}
            md={12}
            lg={12}
          />
          <PaymentMethodWithAccount
            form={form}
            methodName='payment_method'
            methodLabel='Payment Method'
            accountName='account_id'
            accountLabel='Payment Account'
            required
            methodMd={12}
            methodLg={12}
            accountMd={12}
            accountLg={12}
          />
        </Row>

        <Divider style={{ margin: '12px 0' }}>Expense Items</Divider>

        <Form.List
          name='items'
          rules={[
            {
              validator: async (_, items) => {
                if (!items || items.length < 1) {
                  return Promise.reject(new Error('At least one expense item is required'));
                }
              },
            },
          ]}
        >
          {(fields, { add, remove }, { errors }) => (
            <>
              {fields.map(({ key, name, ...restField }, index) => (
                <Row key={key} gutter={[12, 0]} align='middle'>
                  <SelectHead
                    {...restField}
                    name={[name, 'head_id']}
                    label={index === 0 ? 'Expense Head' : ''}
                    required
                    placeholder='Select head'
                    xs={24}
                    sm={10}
                    md={10}
                    lg={10}
                  />
                  <FormInputNumber
                    {...restField}
                    name={[name, 'amount']}
                    label={index === 0 ? 'Amount' : ''}
                    required
                    placeholder='0.00'
                    min={0.01}
                    precision={2}
                    xs={24}
                    sm={6}
                    md={6}
                    lg={6}
                  />
                  <FormInputText
                    {...restField}
                    name={[name, 'description']}
                    label={index === 0 ? 'Item Note' : ''}
                    placeholder='Note'
                    rules={[{ max: 500, message: 'Item note max 500 chars' }]}
                    xs={fields.length > 1 ? 21 : 24}
                    sm={fields.length > 1 ? 7 : 8}
                    md={fields.length > 1 ? 7 : 8}
                    lg={fields.length > 1 ? 7 : 8}
                  />
                  {fields.length > 1 && (
                    <Col
                      xs={3}
                      sm={1}
                      style={{
                        textAlign: 'center',
                        marginTop: index === 0 ? 6 : -18,
                      }}
                    >
                      <Button
                        type='text'
                        danger
                        icon={<DeleteOutlined />}
                        onClick={() => remove(name)}
                      />
                    </Col>
                  )}
                </Row>
              ))}

              <Form.ErrorList errors={errors} />

              <Button
                type='dashed'
                onClick={() => add()}
                block
                icon={<PlusOutlined />}
                style={{ marginTop: 8 }}
              >
                Add Another Item
              </Button>
            </>
          )}
        </Form.List>

        <Row gutter={[12, 0]} style={{ marginTop: 12 }}>
          <FormInputTextArea
            label='Overall Notes'
            name='notes'
            placeholder='Add any general notes for this expense'
            rows={4}
            rules={[{ max: 1000, message: 'Notes must not exceed 1000 characters' }]}
            xs={24}
            sm={16}
            md={16}
            lg={16}
          />
          <FormFileUpload
            label='Receipt Image'
            name='receipt_image'
            accept='image/*'
            maxCount={1}
            fileList={fileList}
            setFileList={setFileList}
            buttonText='Upload Receipt'
            span={24}
            md={8}
            lg={8}
          />
        </Row>

        <Divider style={{ margin: '12px 0' }} />

        <Row justify='space-between' align='middle'>
          <Col>
            <Typography.Text strong style={{ fontSize: 16 }}>
              Total Amount: ৳ {numberWithComma(grandTotal)}
            </Typography.Text>
          </Col>
          <Col>
            <Space>
              <Button onClick={() => dispatch(closeModal())}>Cancel</Button>
              <Button type='primary' htmlType='submit' loading={isLoading}>
                Record Expense
              </Button>
            </Space>
          </Col>
        </Row>
      </Form>
    </Card>
  );
};

export default CreateExpenseModal;
