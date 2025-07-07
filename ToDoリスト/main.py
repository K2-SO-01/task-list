import tkinter as tk
from tkinter import messagebox
import csv
import os

# 保存ファイル名
FILENAME = "tasks.csv"

# ウィンドウ設定
root = tk.Tk()
root.title("To-Do List")
root.geometry("400x600")
root.configure(bg="#f5f5f5")

# タスクリスト表示フレーム
task_frame = tk.Frame(root, bg="#f5f5f5")
task_frame.pack(pady=10)

# タスク保持リスト
tasks = []

# タスクを表示
def display_tasks():
    for widget in task_frame.winfo_children():
        widget.destroy()

    for i, task in enumerate(tasks):
        var = task["var"]
        cb = tk.Checkbutton(task_frame, text=task["text"], variable=var, font=("Arial", 14), bg="#f5f5f5", anchor="w", width=25)
        cb.grid(row=i, column=0, sticky="w", padx=10, pady=5)

        del_btn = tk.Button(task_frame, text="削除", command=lambda i=i: delete_task(i), bg="#ff6666", fg="white", font=("Arial", 12), width=5)
        del_btn.grid(row=i, column=1, padx=5)

# タスクを追加
def add_task():
    text = entry.get().strip()
    if not text:
        messagebox.showwarning("警告", "タスクを入力してください")
        return
    # 重複防止
    if any(task["text"] == text for task in tasks):
        messagebox.showwarning("警告", "同じタスクが既に存在します")
        return 
    var = tk.BooleanVar()
    tasks.append({"text": text, "var": var})
    display_tasks()
    entry.delete(0, tk.END)

        
        
# タスクを削除
def delete_task(index):
    tasks.pop(index)
    display_tasks()

# タスクを保存
def save_tasks():
    with open(FILENAME, mode='w', newline='', encoding='utf-8') as f:
        writer = csv.writer(f)
        for task in tasks:
            writer.writerow([task["text"], task["var"].get()])
    messagebox.showinfo("保存完了", "タスクが保存されました")

# タスクを読み込み
def load_tasks():
    if os.path.exists(FILENAME):
        with open(FILENAME, mode='r', encoding='utf-8') as f:
            reader = csv.reader(f)
            for row in reader:
                if len(row) == 2:
                    text, completed = row
                    var = tk.BooleanVar(value=(completed == 'True'))
                    tasks.append({"text": text, "var": var})
        display_tasks()

# ファイル削除
def clear_all_tasks():
    if messagebox.askyesno("確認", "全てのタスクを削除しますか？"):
        tasks.clear()
        for widget in task_frame.winfo_children():
            widget.destroy()
        if os.path.exists(FILENAME):
            os.remove(FILENAME)
        messagebox.showinfo("削除完了", "全てのタスクが削除されました")

# 入力欄
entry = tk.Entry(root, width=25, font=("Arial", 14))
entry.pack(pady=10)

# 追加ボタン
add_button = tk.Button(root, text="追加", command=add_task, font=("Arial", 14), bg="#4CAF50", fg="white", width=10)
add_button.pack(pady=5)

# 保存、読み込みボタン
btn_frame = tk.Frame(root, bg="#f5f5f5")
btn_frame.pack(pady=10)

save_button = tk.Button(btn_frame, text="保存", command=save_tasks, font=("Arial", 12), bg="#2196F3", fg="white", width=10)
save_button.pack(side=tk.LEFT, padx=5)

load_button = tk.Button(btn_frame, text="読み込み", command=load_tasks, font=("Arial", 12), bg="#9c27b0", fg="white", width=10)
load_button.pack(side=tk.LEFT, padx=5)

# 削除ボタン
clear_button = tk.Button(root, text="全削除", command=clear_all_tasks, font=("Arial", 12), bg="#e53935", fg="white", width=20)
clear_button.pack(pady=10)

# 初期タスク読み込み
load_tasks()

# メインループ
root.mainloop()