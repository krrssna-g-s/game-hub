import Foundation
import Combine

struct WooplioPlayer: Identifiable, Decodable {
    let id: String
    let name: String
    let avatar: String
    let avatarUrl: String?
    let score: Int
    let connected: Bool
}

struct WooplioPuzzleItem: Decodable {
    let id: String
    let kind: String
    let roundTitle: String?
    let prompt: String
    let hint: String?
    let answer: String?
}

struct WooplioDeckState: Decodable {
    let index: Int
    let revealed: Bool
    let showHint: Bool
    let totalItems: Int
    let currentItem: WooplioPuzzleItem?
}

struct WooplioBuzzerEntry: Identifiable, Decodable {
    var id: String { playerId }
    let playerId: String
    let playerName: String
    let avatar: String
    let deltaMs: Int
}

struct WooplioBuzzerState: Decodable {
    let status: String
    let entries: [WooplioBuzzerEntry]
    let activeResponderIndex: Int
}

struct WooplioTambolaState: Decodable {
    let calledNumbers: [Int]
    let currentNumber: Int?
    let autoCall: Bool
}

struct WooplioGKQuestion: Decodable {
    let question: String
    let options: [String]
    let correctIndex: Int?
    let hint: String?
}

struct WooplioGKState: Decodable {
    let index: Int
    let showHint: Bool
    let revealed: Bool
    let question: WooplioGKQuestion?
}

struct WooplioHostRemote: Decodable {
    let active: Bool
    let hostName: String
    let aiProvider: String?
}

struct WooplioRoomState: Decodable {
    let code: String
    let roomName: String?
    let activeGame: String
    let roomLocked: Bool
    let players: [WooplioPlayer]
    let buzzer: WooplioBuzzerState
    let iconPuzzle: WooplioDeckState
    let wordScramble: WooplioDeckState
    let tambola: WooplioTambolaState
    let gkMath: WooplioGKState
    let hostRemote: WooplioHostRemote?
}

private struct RoomStateEnvelope: Decodable {
    let type: String
    let state: WooplioRoomState?
}

@MainActor
final class WooplioSocketClient: ObservableObject {
    @Published var connected = false
    @Published var roomCode: String
    @Published var roomName: String = "Friday Movie Night"
    @Published var roomState: WooplioRoomState?

    private var webSocketTask: URLSessionWebSocketTask?
    private let wsURL = URL(string: "wss://wooplio.com/ws")!

    init() {
        let randomNum = Int.random(in: 1000...9999)
        self.roomCode = "PLAY-\(randomNum)"
    }

    var joinURL: String {
        "https://wooplio.app/play?room=\(roomCode)"
    }

    func connect() {
        disconnect()
        var request = URLRequest(url: wsURL)
        request.setValue("https://wooplio.com", forHTTPHeaderField: "Origin")
        let task = URLSession.shared.webSocketTask(with: request)
        self.webSocketTask = task
        task.resume()
        self.connected = true
        send([
            "type": "host_attach",
            "code": roomCode,
            "roomName": roomName,
            "themeId": "studio",
            "locationId": "us"
        ])
        receiveLoop()
    }

    func disconnect() {
        webSocketTask?.cancel(with: .goingAway, reason: nil)
        webSocketTask = nil
        connected = false
    }

    func send(_ payload: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: payload),
              let text = String(data: data, encoding: .utf8) else { return }
        webSocketTask?.send(.string(text)) { [weak self] err in
            if err != nil {
                Task { @MainActor in self?.scheduleReconnect() }
            }
        }
    }

    private func receiveLoop() {
        webSocketTask?.receive { [weak self] result in
            Task { @MainActor in
                guard let self else { return }
                switch result {
                case .success(let message):
                    if case .string(let text) = message,
                       let data = text.data(using: .utf8),
                       let env = try? JSONDecoder().decode(RoomStateEnvelope.self, from: data),
                       env.type == "room_state",
                       let state = env.state {
                        self.roomState = state
                        self.roomCode = state.code
                        if let name = state.roomName, !name.isEmpty {
                            self.roomName = name
                        }
                    }
                    self.receiveLoop()
                case .failure:
                    self.scheduleReconnect()
                }
            }
        }
    }

    private func scheduleReconnect() {
        connected = false
        Task {
            try? await Task.sleep(nanoseconds: 2_000_000_000)
            self.connect()
        }
    }
}
