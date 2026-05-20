<?php

namespace App\Http\Controllers;

use App\Ai\Agents\Assistant;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Ai\Models\Conversation;

class AiChatController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('ai-chat/index', [
            'conversations' => $request->user()->conversations()->latest()->get(),
        ]);
    }

    public function show(Request $request, string $id): Response
    {
        $conversation = Conversation::where('user_id', $request->user()->id)->findOrFail($id);

        return Inertia::render('ai-chat/index', [
            'conversations' => $request->user()->conversations()->latest()->get(),
            'activeConversation' => $conversation->load('messages'),
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'prompt' => ['required', 'string'],
            'conversation_id' => ['nullable', 'string', 'exists:agent_conversations,id'],
        ]);

        $agent = new Assistant;
        $user = $request->user();

        if ($request->conversation_id) {
            $response = $agent->continue($request->conversation_id, as: $user)
                ->prompt($request->prompt);
        } else {
            $response = $agent->forUser($user)
                ->prompt($request->prompt);
        }

        return to_route('ai-chat.show', $response->conversationId);
    }
}
