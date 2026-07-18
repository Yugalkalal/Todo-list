var app = angular.module("hubApp", ["ngRoute"]);

// 1. SPA Route Interceptor Configuration
app.config(function($routeProvider) {
    $routeProvider
    .when("/todo", { templateUrl: "templates/todo.html", controller: "TodoCtrl" })
    .when("/pomodoro", { templateUrl: "templates/pomodoro.html", controller: "PomodoroCtrl" })
    .when("/calculator", { templateUrl: "templates/calculator.html", controller: "CalcCtrl" })
    .when("/countdown", { templateUrl: "templates/countdown.html", controller: "CountdownCtrl" })
    .otherwise({ redirectTo: "/todo" });
});

// 2. Background Run Engine (Persists Timer, Username, and Custom Onboarding)
app.run(function($rootScope, $interval, $window) {
    // Persistent Global Timer Initial State
    $rootScope.pomo = {
        customStudyMin: 25,
        customBreakMin: 5,
        minutes: 25,
        seconds: 0,
        running: false,
        mode: 'Study', 
        promise: null
    };

    // Onboarding Prompt Sync Layer
    $rootScope.userName = $window.localStorage.getItem("NexusUser");

    if (!$rootScope.userName) {
        var nameInput = "";
        while (!nameInput || nameInput.trim() === "") {
            nameInput = prompt("Welcome to Nexus.OS! Please enter your name to set up your profile workspace:");
        }
        $rootScope.userName = nameInput.trim();
        $window.localStorage.setItem("NexusUser", $rootScope.userName);
    }

    $rootScope.changeName = function() {
        var newName = prompt("Enter a new username:", $rootScope.userName);
        if (newName && newName.trim() !== "") {
            $rootScope.userName = newName.trim();
            $window.localStorage.setItem("NexusUser", $rootScope.userName);
        }
    };

    // Shared Background Pomodoro Methods
    $rootScope.startGlobalTimer = function() {
        if ($rootScope.pomo.running) return;
        $rootScope.pomo.running = true;
        
        $rootScope.pomo.promise = $interval(function() {
            if ($rootScope.pomo.seconds === 0) {
                if ($rootScope.pomo.minutes === 0) {
                    if ($rootScope.pomo.mode === 'Study') {
                        alert("Study focus interval complete! Commencing break period.");
                        $rootScope.pomo.mode = 'Break';
                        $rootScope.pomo.minutes = $rootScope.pomo.customBreakMin;
                    } else {
                        alert("Break segment finished! Ready to focus?");
                        $rootScope.pomo.mode = 'Study';
                        $rootScope.pomo.minutes = $rootScope.pomo.customStudyMin;
                    }
                    $rootScope.pomo.seconds = 0;
                    return;
                }
                $rootScope.pomo.minutes--;
                $rootScope.pomo.seconds = 59;
            } else {
                $rootScope.pomo.seconds--;
            }
        }, 1000);
    };

    $rootScope.pauseGlobalTimer = function() {
        if ($rootScope.pomo.promise) $interval.cancel($rootScope.pomo.promise);
        $rootScope.pomo.running = false;
    };

    $rootScope.resetGlobalTimer = function() {
        if ($rootScope.pomo.promise) $interval.cancel($rootScope.pomo.promise);
        $rootScope.pomo.running = false;
        $rootScope.pomo.mode = 'Study';
        $rootScope.pomo.minutes = $rootScope.pomo.customStudyMin;
        $rootScope.pomo.seconds = 0;
    };

    $rootScope.applyCustomTimes = function() {
        $rootScope.resetGlobalTimer();
    };
});

/* ==========================================================================
   3. TASK WORKSPACE CONTROLLER (Card Matrix Deck)
   ========================================================================== */
app.controller("TodoCtrl", function($scope, $window) {
    $scope.tasks = JSON.parse($window.localStorage.getItem("NexusTasks")) || [];
    $scope.categories = JSON.parse($window.localStorage.getItem("NexusCats")) || ["School", "Personal", "Work"];
    
    $scope.date = new Date();
    $scope.priority = "Medium";
    $scope.category = $scope.categories[0];
    $scope.isEditing = false;
    $scope.editIndex = null;

    $scope.saveToStorage = function() {
        $window.localStorage.setItem("NexusTasks", JSON.stringify($scope.tasks));
        $window.localStorage.setItem("NexusCats", JSON.stringify($scope.categories));
    };

    $scope.addCustomCategory = function() {
        var newCat = prompt("Create a new category space:");
        if (newCat && newCat.trim() !== "" && !$scope.categories.includes(newCat.trim())) {
            $scope.categories.push(newCat.trim());
            $scope.category = newCat.trim();
            $scope.saveToStorage();
        }
    };

    $scope.saveTask = function() {
        if (!$scope.tsk) return;
        var targetTask = {
            name: $scope.tsk,
            date: $scope.date,
            priority: $scope.priority,
            category: $scope.category,
            completed: $scope.isEditing ? $scope.tasks[$scope.editIndex].completed : false
        };

        if ($scope.isEditing) {
            $scope.tasks[$scope.editIndex] = targetTask;
            $scope.isEditing = false;
            $scope.editIndex = null;
        } else {
            $scope.tasks.push(targetTask);
        }
        $scope.saveToStorage();
        $scope.resetForm();
    };

    $scope.delTasks = function(index) {
        $scope.tasks.splice(index, 1);
        $scope.saveToStorage();
    };

    $scope.edTasks = function(index) {
        var item = $scope.tasks[index];
        $scope.tsk = item.name;
        $scope.date = item.date ? new Date(item.date) : new Date();
        $scope.priority = item.priority;
        $scope.category = item.category;
        $scope.isEditing = true;
        $scope.editIndex = index;
    };

    $scope.cancelEdit = function() { 
        $scope.isEditing = false; 
        $scope.resetForm(); 
    };
    
    $scope.resetForm = function() { 
        $scope.tsk = ""; 
        $scope.date = new Date(); 
        $scope.priority = "Medium";
    };
});

/* ==========================================================================
   4. POMODORO UI INTERFACES PASS-THROUGH
   ========================================================================== */
app.controller("PomodoroCtrl", function($scope) {});

/* ==========================================================================
   5. NATIVE CALCULATOR SYSTEM CONTROLLER
   ========================================================================== */
app.controller("CalcCtrl", function($scope) {
    $scope.display = "0";
    var resetOnInput = false;

    $scope.press = function(val) {
        if ($scope.display === "0" || resetOnInput) {
            $scope.display = String(val);
            resetOnInput = false;
        } else {
            $scope.display += String(val);
        }
    };

    $scope.clear = function() { 
        $scope.display = "0"; 
        resetOnInput = false; 
    };

    $scope.evaluate = function() {
        try {
            var mathExpr = $scope.display.replace(/×/g, '*').replace(/÷/g, '/');
            $scope.display = String(Function('"use strict"; return (' + mathExpr + ')')());
            resetOnInput = true;
        } catch (e) {
            $scope.display = "Error";
            resetOnInput = true;
        }
    };
});

/* ==========================================================================
   6. COUNTDOWN DECK CONTROLLER (Fixed Date Instantiations)
   ========================================================================== */
app.controller("CountdownCtrl", function($scope, $interval, $window) {
    var rawSaved = $window.localStorage.getItem("NexusCountdowns");
    $scope.countdowns = rawSaved ? JSON.parse(rawSaved) : [];
    
    $scope.inputTitle = "";
    $scope.inputDate = null; 
    $scope.inputTime = null;

    $scope.saveCountdowns = function() {
        $window.localStorage.setItem("NexusCountdowns", JSON.stringify($scope.countdowns));
    };

    $scope.addCountdown = function() {
        if (!$scope.inputTitle || !$scope.inputDate) {
            alert("Please provide both a Title and a valid target Date.");
            return;
        }
        
        var d = new Date($scope.inputDate);
        var hrs = 0, mins = 0;

        if ($scope.inputTime instanceof Date) {
            hrs = $scope.inputTime.getHours();
            mins = $scope.inputTime.getMinutes();
        }

        var absoluteTarget = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hrs, mins, 0, 0).getTime();

        $scope.countdowns.push({
            title: $scope.inputTitle,
            target: absoluteTarget,
            days: 0, hours: 0, minutes: 0, seconds: 0,
            expired: false
        });

        $scope.saveCountdowns();
        $scope.inputTitle = ""; $scope.inputDate = null; $scope.inputTime = null;
    };

    $scope.removeCard = function(index) {
        $scope.countdowns.splice(index, 1);
        $scope.saveCountdowns();
    };

    $interval(function() {
        var currentPoint = new Date().getTime();
        $scope.countdowns.forEach(function(card) {
            var diff = card.target - currentPoint;
            if (diff <= 0) {
                card.days = card.hours = card.minutes = card.seconds = 0;
                card.expired = true;
                return;
            }
            card.days = Math.floor(diff / (1000 * 60 * 60 * 24));
            card.hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            card.minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            card.seconds = Math.floor((diff % (1000 * 60)) / 1000);
        });
    }, 1000);
});