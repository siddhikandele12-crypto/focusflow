import Map "mo:core/Map";
import Iter "mo:core/Iter";
import Order "mo:core/Order";
import List "mo:core/List";
import Text "mo:core/Text";
import Runtime "mo:core/Runtime";
import Time "mo:core/Time";
import Array "mo:core/Array";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";

actor {
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  type HabitId = Nat;
  type TodoId = Nat;
  type TaskId = Nat;
  type RoomCode = Text;

  var nextHabitId = 0;
  var nextTodoId = 0;
  var nextTaskId = 0;
  var nextRoomCode = 0;

  // User Profile
  public type UserProfile = {
    name : Text;
  };

  let userProfiles = Map.empty<Principal, UserProfile>();

  // Habit Tracking
  public type Habit = {
    user : Principal;
    id : Nat;
    name : Text;
    icon : Text;
    createdAt : Int;
    streak : Nat;
    isCompletedToday : Bool;
  };

  module Habit {
    public func compareById(h1 : Habit, h2 : Habit) : Order.Order {
      Nat.compare(h1.id, h2.id);
    };
  };

  let habits = Map.empty<HabitId, Habit>();

  // Todo Management
  public type Todo = {
    user : Principal;
    id : TodoId;
    title : Text;
    priority : {
      #high;
      #medium;
      #low;
    };
    dueDate : ?Int;
    isCompleted : Bool;
    createdAt : Int;
  };

  module Todo {
    public func compareByPriority(todo1 : Todo, todo2 : Todo) : Order.Order {
      let priorityOrder = switch (todo1.priority, todo2.priority) {
        case (#high, #medium) { #less };
        case (#high, #low) { #less };
        case (#medium, #high) { #greater };
        case (#medium, #low) { #less };
        case (#low, #high) { #greater };
        case (#low, #medium) { #greater };
        case (_, _) { #equal };
      };
      switch (priorityOrder) {
        case (#equal) { Nat.compare(todo1.id, todo2.id) };
        case (order) { order };
      };
    };

    public func compareById(todo1 : Todo, todo2 : Todo) : Order.Order {
      Nat.compare(todo1.id, todo2.id);
    };
  };

  let todos = Map.empty<TodoId, Todo>();

  // Weekly Planner
  public type WeeklyTask = {
    user : Principal;
    id : TaskId;
    dayOfWeek : Nat; // 0 = Mon, 6 = Sun
    title : Text;
    time : Text;
  };

  module WeeklyTask {
    public func compareByDayAndId(task1 : WeeklyTask, task2 : WeeklyTask) : Order.Order {
      let dayOrder = Nat.compare(task1.dayOfWeek, task2.dayOfWeek);
      switch (dayOrder) {
        case (#equal) { Nat.compare(task1.id, task2.id) };
        case (order) { order };
      };
    };
  };

  let weeklyTasks = Map.empty<TaskId, WeeklyTask>();

  // Pomodoro Settings
  public type PomodoroSettings = {
    workMinutes : Nat;
    shortBreakMinutes : Nat;
    longBreakMinutes : Nat;
  };

  let pomodoroSettings = Map.empty<Principal, PomodoroSettings>();

  // Video Signaling
  public type IceCandidate = {
    candidate : Text;
    sdpMid : ?Text;
    sdpMLineIndex : ?Nat;
  };

  public type RoomState = {
    roomCode : RoomCode;
    creator : Principal;
    participant : ?Principal;
    creatorOffer : ?Text;
    creatorAnswer : ?Text;
    participantOffer : ?Text;
    participantAnswer : ?Text;
    creatorIceCandidates : [IceCandidate];
    participantIceCandidates : [IceCandidate];
    createdAt : Int;
  };

  let rooms = Map.empty<RoomCode, RoomState>();

  // User Profile methods
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // Habit methods
  public shared ({ caller }) func createHabit(name : Text, icon : Text) : async HabitId {
    requireUser(caller);
    let id = nextHabitId;
    nextHabitId += 1;
    let habit : Habit = {
      user = caller;
      id;
      name;
      icon;
      createdAt = Time.now();
      streak = 0;
      isCompletedToday = false;
    };
    habits.add(id, habit);
    id;
  };

  public query ({ caller }) func getHabits() : async [Habit] {
    requireUser(caller);
    let userHabits = habits.values().filter(func(h : Habit) : Bool { h.user == caller });
    userHabits.toArray().sort(Habit.compareById);
  };

  public shared ({ caller }) func toggleHabitCompletion(habitId : HabitId) : async () {
    requireUser(caller);
    switch (habits.get(habitId)) {
      case (null) { Runtime.trap("Habit not found") };
      case (?habit) {
        if (habit.user != caller) { Runtime.trap("Not your habit") };
        let updatedHabit = {
          habit with
          isCompletedToday = not habit.isCompletedToday;
          streak = if (habit.isCompletedToday) { habit.streak - 1 } else {
            habit.streak + 1;
          };
        };
        habits.add(habitId, updatedHabit);
      };
    };
  };

  public shared ({ caller }) func deleteHabit(habitId : HabitId) : async () {
    requireUser(caller);
    switch (habits.get(habitId)) {
      case (null) { Runtime.trap("Habit not found") };
      case (?habit) {
        if (habit.user != caller) { Runtime.trap("Not your habit") };
        habits.remove(habitId);
      };
    };
  };

  // Todo methods
  public shared ({ caller }) func createTodo(
    title : Text,
    priority : { #high; #medium; #low },
    dueDate : ?Int,
  ) : async TodoId {
    requireUser(caller);
    let id = nextTodoId;
    nextTodoId += 1;
    let todo : Todo = {
      user = caller;
      id;
      title;
      priority;
      dueDate;
      isCompleted = false;
      createdAt = Time.now();
    };
    todos.add(id, todo);
    id;
  };

  public query ({ caller }) func getTodos() : async [Todo] {
    requireUser(caller);
    let userTodos = todos.values().filter(func(t : Todo) : Bool { t.user == caller });
    userTodos.toArray().sort(Todo.compareByPriority);
  };

  public shared ({ caller }) func toggleTodoCompletion(todoId : TodoId) : async () {
    requireUser(caller);
    switch (todos.get(todoId)) {
      case (null) { Runtime.trap("Todo not found") };
      case (?todo) {
        if (todo.user != caller) { Runtime.trap("Not your todo") };
        let updatedTodo = { todo with isCompleted = not todo.isCompleted };
        todos.add(todoId, updatedTodo);
      };
    };
  };

  public shared ({ caller }) func deleteTodo(todoId : TodoId) : async () {
    requireUser(caller);
    switch (todos.get(todoId)) {
      case (null) { Runtime.trap("Todo not found") };
      case (?todo) {
        if (todo.user != caller) { Runtime.trap("Not your todo") };
        todos.remove(todoId);
      };
    };
  };

  // Weekly Planner
  public shared ({ caller }) func addWeeklyTask(
    dayOfWeek : Nat,
    title : Text,
    time : Text,
  ) : async TaskId {
    requireUser(caller);
    if (dayOfWeek > 6) { Runtime.trap("Invalid day of week") };
    let id = nextTaskId;
    nextTaskId += 1;
    let task : WeeklyTask = {
      user = caller;
      id;
      dayOfWeek;
      title;
      time;
    };
    weeklyTasks.add(id, task);
    id;
  };

  public query ({ caller }) func getWeeklyTasks() : async [WeeklyTask] {
    requireUser(caller);
    let userTasks = weeklyTasks.values().filter(func(t : WeeklyTask) : Bool { t.user == caller });
    userTasks.toArray().sort(WeeklyTask.compareByDayAndId);
  };

  public shared ({ caller }) func deleteWeeklyTask(taskId : TaskId) : async () {
    requireUser(caller);
    switch (weeklyTasks.get(taskId)) {
      case (null) { Runtime.trap("Task not found") };
      case (?task) {
        if (task.user != caller) { Runtime.trap("Not your task") };
        weeklyTasks.remove(taskId);
      };
    };
  };

  // Pomodoro Settings
  public shared ({ caller }) func savePomodoroSettings(settings : PomodoroSettings) : async () {
    requireUser(caller);
    pomodoroSettings.add(caller, settings);
  };

  public query ({ caller }) func getPomodoroSettings() : async PomodoroSettings {
    requireUser(caller);
    switch (pomodoroSettings.get(caller)) {
      case (null) {
        {
          workMinutes = 25;
          shortBreakMinutes = 5;
          longBreakMinutes = 15;
        };
      };
      case (?settings) { settings };
    };
  };

  // Video Signaling methods
  public shared ({ caller }) func createRoom() : async RoomCode {
    requireUser(caller);
    let roomCode = nextRoomCode.toText();
    nextRoomCode += 1;
    let room : RoomState = {
      roomCode;
      creator = caller;
      participant = null;
      creatorOffer = null;
      creatorAnswer = null;
      participantOffer = null;
      participantAnswer = null;
      creatorIceCandidates = [];
      participantIceCandidates = [];
      createdAt = Time.now();
    };
    rooms.add(roomCode, room);
    roomCode;
  };

  public shared ({ caller }) func joinRoom(roomCode : RoomCode) : async () {
    requireUser(caller);
    switch (rooms.get(roomCode)) {
      case (null) { Runtime.trap("Room not found") };
      case (?room) {
        if (room.creator == caller) { Runtime.trap("Cannot join your own room") };
        if (room.participant != null) { Runtime.trap("Room is full") };
        let updatedRoom = { room with participant = ?caller };
        rooms.add(roomCode, updatedRoom);
      };
    };
  };

  public shared ({ caller }) func setOffer(roomCode : RoomCode, offer : Text) : async () {
    requireUser(caller);
    switch (rooms.get(roomCode)) {
      case (null) { Runtime.trap("Room not found") };
      case (?room) {
        if (room.creator == caller) {
          let updatedRoom = { room with creatorOffer = ?offer };
          rooms.add(roomCode, updatedRoom);
        } else if (room.participant == ?caller) {
          let updatedRoom = { room with participantOffer = ?offer };
          rooms.add(roomCode, updatedRoom);
        } else {
          Runtime.trap("Not a member of this room");
        };
      };
    };
  };

  public shared ({ caller }) func setAnswer(roomCode : RoomCode, answer : Text) : async () {
    requireUser(caller);
    switch (rooms.get(roomCode)) {
      case (null) { Runtime.trap("Room not found") };
      case (?room) {
        if (room.creator == caller) {
          let updatedRoom = { room with creatorAnswer = ?answer };
          rooms.add(roomCode, updatedRoom);
        } else if (room.participant == ?caller) {
          let updatedRoom = { room with participantAnswer = ?answer };
          rooms.add(roomCode, updatedRoom);
        } else {
          Runtime.trap("Not a member of this room");
        };
      };
    };
  };

  public shared ({ caller }) func addIceCandidate(roomCode : RoomCode, candidate : IceCandidate) : async () {
    requireUser(caller);
    switch (rooms.get(roomCode)) {
      case (null) { Runtime.trap("Room not found") };
      case (?room) {
        if (room.creator == caller) {
          let updatedCandidates = room.creatorIceCandidates.concat([candidate]);
          let updatedRoom = { room with creatorIceCandidates = updatedCandidates };
          rooms.add(roomCode, updatedRoom);
        } else if (room.participant == ?caller) {
          let updatedCandidates = room.participantIceCandidates.concat([candidate]);
          let updatedRoom = { room with participantIceCandidates = updatedCandidates };
          rooms.add(roomCode, updatedRoom);
        } else {
          Runtime.trap("Not a member of this room");
        };
      };
    };
  };

  public query ({ caller }) func getRoomState(roomCode : RoomCode) : async ?RoomState {
    requireUser(caller);
    switch (rooms.get(roomCode)) {
      case (null) { null };
      case (?room) {
        if (room.creator == caller or room.participant == ?caller) {
          ?room;
        } else {
          Runtime.trap("Not a member of this room");
        };
      };
    };
  };

  public shared ({ caller }) func leaveRoom(roomCode : RoomCode) : async () {
    requireUser(caller);
    switch (rooms.get(roomCode)) {
      case (null) { Runtime.trap("Room not found") };
      case (?room) {
        if (room.creator == caller) {
          rooms.remove(roomCode);
        } else if (room.participant == ?caller) {
          let updatedRoom = {
            room with
            participant = null;
            participantOffer = null;
            participantAnswer = null;
            participantIceCandidates = [];
          };
          rooms.add(roomCode, updatedRoom);
        } else {
          Runtime.trap("Not a member of this room");
        };
      };
    };
  };

  // Helper function for consistent user authorization
  func requireUser(caller : Principal) {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can perform this action");
    };
  };
};
