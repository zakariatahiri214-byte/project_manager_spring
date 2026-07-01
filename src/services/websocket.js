import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

let stompClient = null;

export const connectWebSocket = (userEmail, onNotification) => {
  const socket = new SockJS('http://localhost:8080/ws');
  stompClient = new Client({
    webSocketFactory: () => socket,
    connectHeaders: {
      Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
    },
    onConnect: () => {
      console.log('WebSocket connected');
      // Subscribe to personal notifications
      stompClient.subscribe(`/user/${userEmail}/queue/notifications`, (message) => {
        if (onNotification) onNotification(JSON.parse(message.body));
      });
    },
    onStompError: (frame) => {
      console.error('WebSocket error:', frame);
    },
  });
  stompClient.activate();
  return stompClient;
};

export const subscribeToProject = (projectId, onTaskUpdate, onMessage) => {
  if (!stompClient?.connected) return;

  const taskSub = stompClient.subscribe(
    `/topic/project/${projectId}/tasks`,
    (msg) => onTaskUpdate && onTaskUpdate(JSON.parse(msg.body))
  );

  const msgSub = stompClient.subscribe(
    `/topic/project/${projectId}/messages`,
    (msg) => onMessage && onMessage(JSON.parse(msg.body))
  );

  return () => {
    taskSub.unsubscribe();
    msgSub.unsubscribe();
  };
};

export const subscribeToTaskComments = (taskId, onComment) => {
  if (!stompClient?.connected) return;
  const sub = stompClient.subscribe(
    `/topic/task/${taskId}/comments`,
    (msg) => onComment && onComment(JSON.parse(msg.body))
  );
  return () => sub.unsubscribe();
};

export const disconnectWebSocket = () => {
  if (stompClient) stompClient.deactivate();
};