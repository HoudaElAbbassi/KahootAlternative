export class Player {
  id: string;
  socketId: string;
  nickname: string;
  score: number = 0;
  streak: number = 0;
  connected: boolean = true;
  joinedAt: number;
  correctAnswers: number = 0;

  constructor(socketId: string, nickname: string) {
    this.id = socketId;
    this.socketId = socketId;
    this.nickname = nickname;
    this.joinedAt = Date.now();
  }

  addScore(points: number): void {
    this.score += points;
  }

  incrementStreak(): void {
    this.streak++;
  }

  resetStreak(): void {
    this.streak = 0;
  }

  disconnect(): void {
    this.connected = false;
  }

  reconnect(newSocketId: string): void {
    this.socketId = newSocketId;
    this.id = newSocketId;
    this.connected = true;
  }
}
