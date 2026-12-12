import { API_ENDPOINTS } from '../../../services/api/apiEndpoints';
import { axiosInstance, unwrapEnvelope } from '../../../services/api/axiosInstance';

export const contactService = {
  async submit(payload: {
    name: string;
    email: string;
    subject: string;
    msg: string;
  }): Promise<{ ok: boolean; message: string }> {
    const res = await axiosInstance.post(API_ENDPOINTS.CONTACT.SUBMIT, payload);
    return unwrapEnvelope<{ ok: boolean; message: string }>(res.data);
  },
};
