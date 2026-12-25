import { APIResponse } from '@playwright/test';
import { BaseApiClient } from '../clients/BaseApiClient';
import { CommentPayload } from '../types/api.types';

export class CommentService extends BaseApiClient {
  async getAllComments(): Promise<APIResponse> {
    return this.get('/api/binh-luan');
  }

  async getCommentsByRoom(roomId: number): Promise<APIResponse> {
    return this.get(`/api/binh-luan/lay-binh-luan-theo-phong/${roomId}`);
  }

  async createComment(payload: CommentPayload): Promise<APIResponse> {
    return this.post('/api/binh-luan', payload);
  }

  async updateComment(commentId: number, payload: CommentPayload): Promise<APIResponse> {
    return this.put(`/api/binh-luan/${commentId}`, payload);
  }

  async deleteComment(commentId: number): Promise<APIResponse> {
    return this.delete(`/api/binh-luan/${commentId}`);
  }
}
