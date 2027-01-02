' Wooplio TV — Roku MainScene Controller
' Drives the live TV Hub via WooplioApiTask and Roku remote D-Pad events.

sub init()
    m.roomCode = ""
    m.tvToken = ""
    m.roomState = invalid
    m.baseUrl = "https://wooplio.com"

    m.roomCodeLabel = m.top.findNode("roomCodeLabel")
    m.joinHint = m.top.findNode("joinHint")
    m.statusBadge = m.top.findNode("statusBadge")
    m.gameList = m.top.findNode("gameList")
    m.stageGameTitle = m.top.findNode("stageGameTitle")
    m.stagePrompt = m.top.findNode("stagePrompt")
    m.stageHint = m.top.findNode("stageHint")
    m.stageAnswer = m.top.findNode("stageAnswer")
    m.stageBuzzer = m.top.findNode("stageBuzzer")
    m.playersHeader = m.top.findNode("playersHeader")
    m.playersBody = m.top.findNode("playersBody")
    m.pollTimer = m.top.findNode("pollTimer")

    ' Populate game picker
    m.games = [
        { id: "icon_puzzle", title: "Icon & Picture Puzzles" },
        { id: "word_scramble", title: "Word Scrambles" },
        { id: "gk_math", title: "GK & Math Quiz" },
        { id: "buzzer", title: "3D Universal Buzzer" },
        { id: "tambola", title: "90-Ball Tambola" },
        { id: "lobby", title: "Return to Lobby" }
    ]

    content = CreateObject("roSGNode", "ContentNode")
    for each g in m.games
        item = content.CreateChild("ContentNode")
        item.title = g.title
    end for
    m.gameList.content = content
    m.gameList.observeField("itemSelected", "onGameSelected")
    m.gameList.setFocus(true)

    m.pollTimer.observeField("fire", "onPollTick")

    createRoom()
end sub

sub createRoom()
    m.statusBadge.text = "Creating room..."
    m.createTask = CreateObject("roSGNode", "WooplioApiTask")
    m.createTask.baseUrl = m.baseUrl
    m.createTask.requestType = "create_room"
    m.createTask.observeField("response", "onApiResponse")
    m.createTask.observeField("errorMessage", "onApiError")
    m.createTask.control = "RUN"
end sub

sub onPollTick()
    if m.roomCode = "" then return
    if m.pollTask <> invalid and m.pollTask.state = "run" then return

    m.pollTask = CreateObject("roSGNode", "WooplioApiTask")
    m.pollTask.baseUrl = m.baseUrl
    m.pollTask.requestType = "poll_state"
    m.pollTask.roomCode = m.roomCode
    m.pollTask.tvToken = m.tvToken
    m.pollTask.observeField("response", "onApiResponse")
    m.pollTask.observeField("errorMessage", "onApiError")
    m.pollTask.control = "RUN"
end sub

sub sendAction(payload as Object)
    if m.roomCode = "" or m.tvToken = "" then return
    m.actionTask = CreateObject("roSGNode", "WooplioApiTask")
    m.actionTask.baseUrl = m.baseUrl
    m.actionTask.requestType = "send_action"
    m.actionTask.roomCode = m.roomCode
    m.actionTask.tvToken = m.tvToken
    m.actionTask.actionPayload = payload
    m.actionTask.observeField("response", "onApiResponse")
    m.actionTask.observeField("errorMessage", "onApiError")
    m.actionTask.control = "RUN"
end sub

sub onApiResponse(event as Object)
    res = event.getData()
    if res = invalid or res.data = invalid then return

    if res.kind = "create_room"
        m.roomCode = res.data.code
        m.roomName = "Friday Movie Night"
        if res.data.roomName <> invalid and res.data.roomName <> ""
            m.roomName = res.data.roomName
        end if
        m.tvToken = res.data.tvToken
        m.roomCodeLabel.text = m.roomName + "  •  " + m.roomCode
        if res.data.joinUrl <> invalid
            m.joinHint.text = "JOIN ON PHONE: " + res.data.joinUrl
        end if
        m.statusBadge.text = "LIVE • " + m.roomCode
        if res.data.state <> invalid
            renderState(res.data.state)
        end if
        m.pollTimer.control = "start"
    else if res.kind = "poll_state" or res.kind = "send_action"
        m.statusBadge.text = "LIVE • " + m.roomCode
        if res.data.state <> invalid
            renderState(res.data.state)
        end if
    end if
end sub

sub onApiError(event as Object)
    err = event.getData()
    if err <> invalid and err <> ""
        m.statusBadge.text = "Offline: " + err
    end if
end sub

sub onGameSelected(event as Object)
    idx = event.getData()
    if idx < 0 or idx >= m.games.Count() then return
    selected = m.games[idx]
    sendAction({
        type: "start_game",
        gameId: selected.id,
        packOrCategory: "regional",
        puzzleCount: 10
    })
end sub

sub renderState(state as Object)
    m.roomState = state
    if state.roomName <> invalid and state.roomName <> ""
        m.roomName = state.roomName
        m.roomCodeLabel.text = m.roomName + "  •  " + m.roomCode
    end if
    activeGame = "lobby"
    if state.activeGame <> invalid then activeGame = state.activeGame

    ' Render players list
    players = state.players
    if players <> invalid and players.Count() > 0
        m.playersHeader.text = "PLAYERS (" + Str(players.Count()).Trim() + ")"
        lines = ""
        for each p in players
            pName = "Player"
            pScore = 0
            if p.name <> invalid then pName = p.name
            if p.score <> invalid then pScore = p.score
            lines = lines + pName + "  —  " + Str(pScore).Trim() + " pts" + Chr(10)
        end for
        m.playersBody.text = lines
    else
        m.playersHeader.text = "PLAYERS (0)"
        m.playersBody.text = "Waiting for phones to join at wooplio.app/play..."
    end if

    ' Reset stage fields
    m.stageHint.text = ""
    m.stageAnswer.text = ""
    m.stageBuzzer.text = ""

    if activeGame = "lobby"
        m.stageGameTitle.text = "LIVING ROOM LOBBY"
        m.stagePrompt.text = "Pick a game on the left or scan/open wooplio.app/play with code " + m.roomCode
    else if activeGame = "icon_puzzle"
        m.stageGameTitle.text = "ICON & PICTURE PUZZLES"
        ip = state.iconPuzzle
        if ip <> invalid and ip.currentItem <> invalid
            if ip.currentItem.icons <> invalid
                m.stagePrompt.text = ip.currentItem.icons
            else if ip.currentItem.prompt <> invalid
                m.stagePrompt.text = ip.currentItem.prompt
            end if
            if ip.showHint = true and ip.currentItem.hint <> invalid
                m.stageHint.text = "HINT: " + ip.currentItem.hint
            end if
            if ip.revealed = true and ip.currentItem.answer <> invalid
                m.stageAnswer.text = "ANSWER: " + ip.currentItem.answer
            end if
        end if
        renderBuzzerBanner(state.buzzer)
    else if activeGame = "word_scramble"
        m.stageGameTitle.text = "WORD SCRAMBLES"
        ws = state.wordScramble
        if ws <> invalid and ws.currentItem <> invalid
            if ws.currentItem.scrambled <> invalid
                m.stagePrompt.text = ws.currentItem.scrambled
            end if
            if ws.showHint = true and ws.currentItem.hint <> invalid
                m.stageHint.text = "HINT: " + ws.currentItem.hint
            end if
            if ws.revealed = true and ws.currentItem.answer <> invalid
                m.stageAnswer.text = "ANSWER: " + ws.currentItem.answer
            end if
        end if
        renderBuzzerBanner(state.buzzer)
    else if activeGame = "gk_math"
        m.stageGameTitle.text = "AGE-ADAPTIVE GK & MATH"
        gk = state.gkMath
        if gk <> invalid and gk.question <> invalid
            if gk.question.prompt <> invalid
                m.stagePrompt.text = gk.question.prompt
            end if
            if gk.showHint = true and gk.question.hint <> invalid
                m.stageHint.text = "HINT: " + gk.question.hint
            end if
            if gk.revealed = true and gk.question.answer <> invalid
                m.stageAnswer.text = "ANSWER: " + gk.question.answer
            end if
        end if
        renderBuzzerBanner(state.buzzer)
    else if activeGame = "buzzer"
        m.stageGameTitle.text = "3D UNIVERSAL BUZZER"
        m.stagePrompt.text = "Tap the 3D Buzzer on your phone!"
        renderBuzzerBanner(state.buzzer)
    else if activeGame = "tambola"
        m.stageGameTitle.text = "90-BALL TAMBOLA / HOUSIE"
        tb = state.tambola
        if tb <> invalid
            if tb.currentNumber <> invalid
                m.stagePrompt.text = "BALL #" + Str(tb.currentNumber).Trim()
            else
                m.stagePrompt.text = "Press PLAY or RIGHT to draw the first ball!"
            end if
            if tb.calledNumbers <> invalid
                m.stageHint.text = "Called: " + Str(tb.calledNumbers.Count()).Trim() + " / 90"
            end if
            if tb.lastBanner <> invalid and tb.lastBanner <> ""
                m.stageAnswer.text = tb.lastBanner
            end if
        end if
    else
        m.stageGameTitle.text = UCase(activeGame)
        m.stagePrompt.text = "Active game synced with connected phones."
    end if
end sub

sub renderBuzzerBanner(buzzer as Dynamic)
    if buzzer = invalid then return
    if buzzer.entries <> invalid and buzzer.entries.Count() > 0
        first = buzzer.entries[0]
        if first.name <> invalid
            m.stageBuzzer.text = "BUZZED FIRST: " + first.name
            return
        end if
    end if
    if buzzer.status = "armed"
        m.stageBuzzer.text = "BUZZER ARMED — Ready for phones"
    else
        m.stageBuzzer.text = "BUZZER LOCKED — Press PLAY to re-arm"
    end if
end sub

function onKeyEvent(key as String, press as Boolean) as Boolean
    if not press then return false

    activeGame = "lobby"
    if m.roomState <> invalid and m.roomState.activeGame <> invalid
        activeGame = m.roomState.activeGame
    end if

    if key = "back" and activeGame <> "lobby"
        sendAction({ type: "start_game", gameId: "lobby" })
        return true
    else if key = "right"
        if activeGame = "icon_puzzle"
            sendAction({ type: "icon_next" })
            return true
        else if activeGame = "word_scramble"
            sendAction({ type: "scramble_next" })
            return true
        else if activeGame = "gk_math"
            sendAction({ type: "gk_next" })
            return true
        else if activeGame = "tambola"
            sendAction({ type: "tambola_draw" })
            return true
        end if
    else if key = "left"
        if activeGame = "icon_puzzle"
            sendAction({ type: "icon_prev" })
            return true
        else if activeGame = "word_scramble"
            sendAction({ type: "scramble_prev" })
            return true
        else if activeGame = "gk_math"
            sendAction({ type: "gk_prev" })
            return true
        end if
    else if key = "play"
        if activeGame = "icon_puzzle"
            sendAction({ type: "icon_toggle_hint" })
            return true
        else if activeGame = "word_scramble"
            sendAction({ type: "scramble_toggle_hint" })
            return true
        else if activeGame = "gk_math"
            sendAction({ type: "gk_toggle_hint" })
            return true
        else if activeGame = "tambola"
            sendAction({ type: "tambola_draw" })
            return true
        else if activeGame = "buzzer"
            sendAction({ type: "buzzer_arm" })
            return true
        end if
    else if key = "options"
        if activeGame = "icon_puzzle"
            sendAction({ type: "icon_reveal" })
            return true
        else if activeGame = "word_scramble"
            sendAction({ type: "scramble_reveal" })
            return true
        else if activeGame = "gk_math"
            sendAction({ type: "gk_reveal" })
            return true
        else if activeGame = "buzzer"
            sendAction({ type: "buzzer_lock" })
            return true
        end if
    end if

    return false
end function
