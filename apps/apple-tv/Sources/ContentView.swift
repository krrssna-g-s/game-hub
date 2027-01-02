import SwiftUI

struct GameCatalogEntry: Identifiable {
    let id: String
    let emoji: String
    let title: String
    let badge: String
}

private let wooplioGames: [GameCatalogEntry] = [
    .init(id: "icon_puzzle", emoji: "🧩", title: "Icon & Picture Puzzles", badge: "Movies · Rebus"),
    .init(id: "word_scramble", emoji: "🔤", title: "Word Scrambles", badge: "3D Letter Tiles"),
    .init(id: "gk_math", emoji: "🌍", title: "Age-Adaptive GK & Math", badge: "Regional Trivia"),
    .init(id: "buzzer", emoji: "🚨", title: "Universal 3D Buzzer", badge: "Phone Sync"),
    .init(id: "tambola", emoji: "🎱", title: "90-Ball Bingo & Housie", badge: "1–3 Tickets"),
    .init(id: "memory", emoji: "🧠", title: "Memory Pattern Clash", badge: "Visual Recall"),
    .init(id: "word_rush", emoji: "⚡", title: "Word Rush 45s", badge: "9-Letter Sprint"),
    .init(id: "vault", emoji: "🔐", title: "Vault Breakers Co-op", badge: "4-Dial Heist"),
    .init(id: "reflex", emoji: "⏱️", title: "Millisecond Reflex Duel", badge: "Fastest Fingers"),
    .init(id: "treasure", emoji: "🗺️", title: "Treasure Hunt Live", badge: "Real-World Clues")
]

struct ContentView: View {
    @EnvironmentObject var socket: WooplioSocketClient
    @State private var showSplash = true

    var body: some View {
        ZStack {
            WooplioTheme.bg.ignoresSafeArea()
            if showSplash {
                SplashStageView(onEnter: { withAnimation(.easeInOut) { showSplash = false } })
            } else if let state = socket.roomState, state.activeGame != "lobby" {
                ActiveGameStageView(state: state)
            } else {
                TVLobbyHubView()
            }
        }
    }
}

private struct SplashStageView: View {
    @EnvironmentObject var socket: WooplioSocketClient
    let onEnter: () -> Void
    @State private var appeared = false

    var body: some View {
        VStack(spacing: 36) {
            Spacer()
            ZStack {
                RoundedRectangle(cornerRadius: 42, style: .continuous)
                    .fill(WooplioTheme.pureWhite.opacity(0.18))
                    .frame(width: 210, height: 210)
                    .blur(radius: 32)
                    .opacity(appeared ? 0.65 : 0)

                RoundedRectangle(cornerRadius: 42, style: .continuous)
                    .fill(WooplioTheme.surface)
                    .frame(width: 200, height: 200)
                    .overlay(
                        Text("W")
                            .font(.system(size: 112, weight: .black, design: .rounded))
                            .foregroundStyle(WooplioTheme.pureWhite)
                    )
                    .overlay(
                        RoundedRectangle(cornerRadius: 42, style: .continuous)
                            .stroke(WooplioTheme.glassBorder, lineWidth: 1.5)
                    )
                    .scaleEffect(appeared ? 1.0 : 0.72)
                    .opacity(appeared ? 1.0 : 0)
            }

            VStack(spacing: 12) {
                Text("Wooplio")
                    .font(.system(size: 76, weight: .bold, design: .rounded))
                    .foregroundColor(WooplioTheme.ink)
                Text("Smart TV Party Hub · Scan at wooplio.app/play")
                    .font(.title3)
                    .foregroundColor(WooplioTheme.muted)
            }

            HStack(spacing: 32) {
                Button(action: onEnter) {
                    Label("Enter Game Hub", systemImage: "play.fill")
                        .font(.title3.bold())
                        .foregroundColor(WooplioTheme.inkOnWhite)
                        .padding(.horizontal, 40)
                        .padding(.vertical, 18)
                }
                .buttonStyle(.borderedProminent)
                .tint(WooplioTheme.pureWhite)

                HStack(spacing: 20) {
                    QRCodeView(urlString: socket.joinURL, size: 140)
                    VStack(alignment: .leading, spacing: 6) {
                        Text(socket.roomName)
                            .font(.title2.bold())
                            .foregroundColor(WooplioTheme.pureWhite)
                        Text(socket.roomCode)
                            .font(.system(size: 28, weight: .semibold, design: .monospaced))
                            .foregroundColor(WooplioTheme.platinum)
                        Text("wooplio.app/play")
                            .font(.callout.monospaced())
                            .foregroundColor(WooplioTheme.muted)
                    }
                }
                .padding(20)
                .background(WooplioTheme.surface)
                .clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous))
            }
            Spacer()
        }
        .onAppear {
            withAnimation(.spring(response: 0.7, dampingFraction: 0.72)) {
                appeared = true
            }
        }
    }
}

private struct TVLobbyHubView: View {
    @EnvironmentObject var socket: WooplioSocketClient
    private let columns = Array(repeating: GridItem(.flexible(), spacing: 28), count: 5)

    var body: some View {
        VStack(alignment: .leading, spacing: 32) {
            HStack(alignment: .center) {
                HStack(spacing: 18) {
                    Text("Wooplio")
                        .font(.system(size: 32, weight: .bold, design: .rounded))
                        .foregroundColor(WooplioTheme.pureWhite)
                    Text("•")
                        .foregroundColor(WooplioTheme.muted)
                    Text("\(socket.roomState?.players.count ?? 0) Players Connected")
                        .font(.title3.weight(.medium))
                        .foregroundColor(WooplioTheme.platinum)
                }
                .padding(.horizontal, 28)
                .padding(.vertical, 16)
                .wooplioLiquidGlassCapsule()

                Spacer()

                HStack(spacing: 18) {
                    QRCodeView(urlString: socket.joinURL, size: 96)
                    VStack(alignment: .leading, spacing: 4) {
                        Text(socket.roomName)
                            .font(.title3.bold())
                            .foregroundColor(WooplioTheme.pureWhite)
                        Text(socket.roomCode)
                            .font(.callout.monospaced().bold())
                            .foregroundColor(WooplioTheme.platinum)
                        if let remote = socket.roomState?.hostRemote, remote.active {
                            Text("Host: \(remote.hostName)")
                                .font(.caption.bold())
                                .foregroundColor(WooplioTheme.pureWhite)
                        }
                    }
                }
                .padding(.horizontal, 24)
                .padding(.vertical, 14)
                .wooplioLiquidGlassCapsule()
            }

            LazyVGrid(columns: columns, spacing: 28) {
                ForEach(wooplioGames) { game in
                    Button {
                        socket.send([
                            "type": "start_game",
                            "gameId": game.id,
                            "sourceMode": "available",
                            "packOrCategory": "regional",
                            "puzzleCount": 10,
                            "shuffle": true
                        ])
                    } label: {
                        VStack(alignment: .leading, spacing: 12) {
                            Text(game.emoji)
                                .font(.system(size: 48))
                            Text(game.title)
                                .font(.headline)
                                .foregroundColor(WooplioTheme.ink)
                                .lineLimit(2)
                            Text(game.badge)
                                .font(.caption)
                                .foregroundColor(WooplioTheme.coral)
                        }
                        .frame(maxWidth: .infinity, minHeight: 190, alignment: .leading)
                        .padding(22)
                        .background(WooplioTheme.surface)
                        .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
                    }
                    .buttonStyle(.card)
                }
            }
            Spacer()
        }
        .padding(56)
    }
}

private struct ActiveGameStageView: View {
    @EnvironmentObject var socket: WooplioSocketClient
    let state: WooplioRoomState

    var body: some View {
        HStack(spacing: 32) {
            // Left Players & Buzzer Rail
            VStack(alignment: .leading, spacing: 16) {
                Text("PLAYERS (\(state.players.count))")
                    .font(.caption.bold())
                    .foregroundColor(WooplioTheme.muted)
                ForEach(state.players.sorted(by: { $0.score > $1.score })) { player in
                    HStack {
                        Text("\(player.avatar) \(player.name)")
                            .font(.callout.bold())
                            .foregroundColor(WooplioTheme.ink)
                        Spacer()
                        Text("\(player.score)")
                            .font(.callout.monospaced().bold())
                            .foregroundColor(WooplioTheme.accent)
                    }
                    .padding(14)
                    .background(WooplioTheme.surface)
                    .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                }
                Spacer()
                Button("← Back to Lobby") {
                    socket.send(["type": "start_game", "gameId": "lobby"])
                }
            }
            .frame(width: 340)

            // Center Live Game Stage
            VStack(spacing: 36) {
                HStack {
                    Text(state.activeGame.uppercased())
                        .font(.headline)
                        .foregroundColor(WooplioTheme.coral)
                    Spacer()
                    Text(state.code)
                        .font(.headline.monospaced())
                        .foregroundColor(WooplioTheme.accent)
                }

                Spacer()
                stageContent
                Spacer()
                stageControls
            }
            .padding(44)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(WooplioTheme.surface)
            .clipShape(RoundedRectangle(cornerRadius: 32, style: .continuous))
        }
        .padding(48)
        .onExitCommand {
            socket.send(["type": "start_game", "gameId": "lobby"])
        }
    }

    @ViewBuilder
    private var stageContent: some View {
        if state.activeGame == "icon_puzzle", let item = state.iconPuzzle.currentItem {
            VStack(spacing: 24) {
                Text(item.prompt)
                    .font(.system(size: 112))
                    .lineLimit(1)
                    .minimumScaleFactor(0.4)
                if state.iconPuzzle.showHint, let hint = item.hint {
                    Text("💡 \(hint)").font(.title2).foregroundColor(.yellow)
                }
                if state.iconPuzzle.revealed, let ans = item.answer {
                    Text(ans).font(.system(size: 64, weight: .bold)).foregroundColor(WooplioTheme.mint)
                }
            }
        } else if state.activeGame == "word_scramble", let item = state.wordScramble.currentItem {
            VStack(spacing: 24) {
                Text(item.prompt)
                    .font(.system(size: 84, weight: .black, design: .rounded))
                    .tracking(12)
                    .foregroundColor(WooplioTheme.ink)
                    .lineLimit(1)
                    .minimumScaleFactor(0.4)
                if state.wordScramble.revealed, let ans = item.answer {
                    Text(ans).font(.system(size: 64, weight: .bold)).foregroundColor(WooplioTheme.mint)
                }
            }
        } else if state.activeGame == "tambola" {
            VStack(spacing: 20) {
                Text(state.tambola.currentNumber.map(String.init) ?? "—")
                    .font(.system(size: 140, weight: .black, design: .rounded))
                    .foregroundColor(WooplioTheme.coral)
                Text("Called: \(state.tambola.calledNumbers.count) / 90")
                    .font(.title2)
                    .foregroundColor(WooplioTheme.muted)
            }
        } else if state.activeGame == "gk_math", let q = state.gkMath.question {
            VStack(spacing: 24) {
                Text(q.question)
                    .font(.title.bold())
                    .multilineTextAlignment(.center)
                    .foregroundColor(WooplioTheme.ink)
                LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 18) {
                    ForEach(Array(q.options.enumerated()), id: \.offset) { idx, opt in
                        Text("\(idx + 1). \(opt)")
                            .font(.title3.bold())
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .padding(22)
                            .background(state.gkMath.revealed && q.correctIndex == idx ? Color.green.opacity(0.35) : WooplioTheme.bg)
                            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                    }
                }
            }
        } else {
            VStack(spacing: 16) {
                Text("Live Stage Active on Apple TV")
                    .font(.largeTitle.bold())
                    .foregroundColor(WooplioTheme.ink)
                if let first = state.buzzer.entries.first {
                    Text("🔔 #1 \(first.avatar) \(first.playerName)")
                        .font(.title.bold())
                        .foregroundColor(WooplioTheme.mint)
                } else {
                    Text("Use Siri Remote or Mobile Host Remote at wooplio.app/host")
                        .font(.title3)
                        .foregroundColor(WooplioTheme.muted)
                }
            }
        }
    }

    @ViewBuilder
    private var stageControls: some View {
        HStack(spacing: 20) {
            if state.activeGame == "icon_puzzle" {
                Button("◀ Prev") { socket.send(["type": "icon_prev"]) }
                Button("💡 Hint") { socket.send(["type": "icon_toggle_hint"]) }
                Button("👁 Reveal") { socket.send(["type": "icon_reveal"]) }
                Button("Next ▶") { socket.send(["type": "icon_next"]) }
            } else if state.activeGame == "word_scramble" {
                Button("◀ Prev") { socket.send(["type": "scramble_prev"]) }
                Button("💡 Hint") { socket.send(["type": "scramble_toggle_hint"]) }
                Button("👁 Reveal") { socket.send(["type": "scramble_reveal"]) }
                Button("Next ▶") { socket.send(["type": "scramble_next"]) }
            } else if state.activeGame == "gk_math" {
                Button("◀ Prev") { socket.send(["type": "gk_prev"]) }
                Button("💡 Hint") { socket.send(["type": "gk_toggle_hint"]) }
                Button("👁 Reveal") { socket.send(["type": "gk_reveal"]) }
                Button("Next ▶") { socket.send(["type": "gk_next"]) }
            } else if state.activeGame == "tambola" {
                Button("🎱 Draw Next Number") { socket.send(["type": "tambola_draw"]) }
            } else {
                Button("🚨 Arm Buzzer") { socket.send(["type": "buzzer_arm"]) }
                Button("🔒 Lock") { socket.send(["type": "buzzer_lock"]) }
            }
        }
    }
}
