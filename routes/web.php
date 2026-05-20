<?php

use App\Http\Controllers\AiChatController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');

    Route::get('ai-chat', [AiChatController::class, 'index'])->name('ai-chat.index');
    Route::get('ai-chat/{id}', [AiChatController::class, 'show'])->name('ai-chat.show');
    Route::post('ai-chat', [AiChatController::class, 'store'])->name('ai-chat.store');
});

require __DIR__.'/settings.php';
