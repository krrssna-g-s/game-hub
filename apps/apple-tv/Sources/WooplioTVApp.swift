import SwiftUI

@main
struct WooplioTVApp: App {
    @StateObject private var socket = WooplioSocketClient()

    var body: some Scene {
        WindowGroup {
            ContentView()
                .environmentObject(socket)
                .preferredColorScheme(.dark)
                .onAppear {
                    socket.connect()
                }
        }
    }
}

