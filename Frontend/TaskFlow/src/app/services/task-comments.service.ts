import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { environment } from '../../environments/environment';

import {
  TaskComment,
  CreateTaskComment,
  UpdateTaskComment
} from '../interfaces/task-comment.interface';

@Injectable({
  providedIn: 'root'
})
export class TaskCommentsService {

  private _http = inject(HttpClient);

  private apiUrl = environment.apiUrl + '/Tasks';

  // GET ALL COMMENTS
  getAll(taskId: number) {

    return this._http.get<TaskComment[]>(
      `${this.apiUrl}/${taskId}/comments`
    );

  }

  // GET COMMENT BY ID
  getById(taskId: number, id: number) {

    return this._http.get<TaskComment>(
      `${this.apiUrl}/${taskId}/comments/${id}`
    );

  }

  // CREATE COMMENT
  create(taskId: number, dto: CreateTaskComment) {

    return this._http.post<TaskComment>(
      `${this.apiUrl}/${taskId}/comments`,
      dto
    );

  }

  // UPDATE COMMENT
  update(
    taskId: number,
    id: number,
    dto: UpdateTaskComment
  ) {

    return this._http.put<void>(
      `${this.apiUrl}/${taskId}/comments/${id}`,
      dto
    );

  }

  // DELETE COMMENT
  delete(taskId: number, id: number) {

    return this._http.delete<void>(
      `${this.apiUrl}/${taskId}/comments/${id}`
    );

  }

}